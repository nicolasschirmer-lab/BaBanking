"""Isolated portfolio baseline with explicit discontinuity (PORT-ANO-002).

The legacy Store and its revision-1 continuity rule remain unchanged. A baseline
database has a different SQLite application ID and its own append-only stream.
Invalid historical blobs are archived as bytes, never imported as valid rows.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import sqlite3
import sys
import tempfile
from pathlib import Path

from .audit_history import audit_history, MAX_HISTORY, MAX_TOTAL_BYTES
from .store import (MAX_BYTES, SHA, Conflict, Invalid, canonical, digest, exact,
                    integer, now, parse_json, parse_registry_bytes, valid_id)
from .sync import bounded, git_blob

APPLICATION_ID = 0x4154424C  # ATBL
BASELINE_SCHEMA_VERSION = 1
DECISION = re.compile(r'https://github\.com/nicolasschirmer-lab/BaBanking/issues/[1-9][0-9]*(?:#issuecomment-[1-9][0-9]*)?')
HASH = re.compile(r'[0-9a-f]{64}')
SCHEMA = """
CREATE TABLE baseline_meta(
  singleton INTEGER PRIMARY KEY CHECK(singleton=1),
  workspace_id TEXT NOT NULL UNIQUE,
  anchor_revision INTEGER NOT NULL CHECK(anchor_revision>1),
  anchor_commit TEXT NOT NULL,
  anchor_blob_sha TEXT NOT NULL,
  history_report BLOB NOT NULL,
  history_report_sha256 TEXT NOT NULL,
  decision_ref TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE archived_snapshots(
  source_commit TEXT PRIMARY KEY,
  revision INTEGER NOT NULL CHECK(revision>0),
  blob_sha TEXT NOT NULL,
  raw BLOB NOT NULL
);
CREATE TABLE baseline_revisions(
  revision INTEGER PRIMARY KEY CHECK(revision>1),
  observed_on TEXT NOT NULL,
  source_commit TEXT NOT NULL UNIQUE,
  blob_sha TEXT NOT NULL,
  digest TEXT NOT NULL,
  payload TEXT NOT NULL,
  raw BLOB NOT NULL,
  imported_at TEXT NOT NULL
);
CREATE TABLE append_journal(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  attempted_revision INTEGER,
  attempted_commit TEXT,
  status TEXT NOT NULL CHECK(status IN ('IMPORTED','UNCHANGED','BLOCKED')),
  before_revision INTEGER NOT NULL,
  after_revision INTEGER NOT NULL,
  error_code TEXT,
  occurred_at TEXT NOT NULL
);
"""


def _sha256(data):
    return hashlib.sha256(data).hexdigest()


def _open(path, readonly=False):
    uri = Path(path).resolve().as_uri() + '?mode=' + ('ro' if readonly else 'rw')
    con = sqlite3.connect(uri, uri=True, timeout=5, isolation_level=None)
    con.row_factory = sqlite3.Row
    try:
        if readonly:
            con.execute('PRAGMA query_only=ON')
        if (con.execute('PRAGMA application_id').fetchone()[0] != APPLICATION_ID
            or con.execute('PRAGMA user_version').fetchone()[0] != BASELINE_SCHEMA_VERSION):
            raise Invalid('Base baseline inconnue')
        return con
    except BaseException:
        con.close()
        raise


def _check_anchor(raw, source_commit, blob_sha):
    if (not isinstance(source_commit, str) or not SHA.fullmatch(source_commit)
        or not isinstance(blob_sha, str) or not SHA.fullmatch(blob_sha)
        or git_blob(raw) != blob_sha):
        raise Invalid('Source ou empreinte baseline invalide')
    registry = parse_registry_bytes(raw)
    return registry, canonical(registry)


def _archive_input(manifest_path, report_path):
    """Materialize exact private inputs, reverify all history and the pinned report."""
    report_raw = bounded(Path(report_path), 1_000_000)
    claimed = parse_json(report_raw)
    actual = audit_history(manifest_path)
    if claimed != actual or actual['status'] != 'BLOCKED':
        raise Invalid('Rapport historique non concordant ou discontinuité non établie')
    if actual['hashVerifiedCount'] != actual['snapshotCount'] or actual['missingRevisions']:
        raise Invalid('Archivage historique incomplet ou empreinte non vérifiée')
    manifest_path = Path(manifest_path)
    manifest = parse_json(bounded(manifest_path, 1_000_000))
    records = []
    for entry in manifest['entries']:
        local = manifest_path.resolve().parent / entry['file']
        if local.is_symlink() or not local.is_file():
            raise Invalid('Source archive invalide')
        raw = bounded(local, MAX_BYTES)
        if git_blob(raw) != entry['blobSha']:
            raise Invalid('Octets archive divergents')
        records.append((entry['commit'], entry['revision'], entry['blobSha'], raw))
    return actual, report_raw, records


def initialize_baseline(path, *, workspace, history_manifest, history_report,
                        anchor_file, source_commit, blob_sha, decision_ref,
                        accept_discontinuity=False):
    """Create exactly one new baseline database. No legacy database is changed."""
    if accept_discontinuity is not True or not valid_id(workspace) or not isinstance(decision_ref, str) or not DECISION.fullmatch(decision_ref):
        raise Invalid('Décision explicite de discontinuité et espace requis')
    report, report_raw, archive = _archive_input(history_manifest, history_report)
    anchor = Path(anchor_file)
    if anchor.is_symlink() or not anchor.is_file():
        raise Invalid('Source baseline invalide')
    raw = bounded(anchor, MAX_BYTES)
    registry, payload = _check_anchor(raw, source_commit, blob_sha)
    revision = registry['revision']
    if revision != report['expectedLatestRevision'] + 1 or any(row[0] == source_commit for row in archive):
        raise Invalid('La baseline doit suivre exactement l’inventaire historique')
    # A baseline establishes a new stream; the old revision numbering is retained.
    path = Path(path)
    fd = os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
    os.close(fd)
    try:
        con = sqlite3.connect(path, isolation_level=None)
        try:
            con.executescript('BEGIN IMMEDIATE;' + SCHEMA
                              + f'PRAGMA application_id={APPLICATION_ID};PRAGMA user_version={BASELINE_SCHEMA_VERSION};')
            stamp = now()
            con.execute('INSERT INTO baseline_meta VALUES(1,?,?,?,?,?,?,?,?)',
                        (workspace, revision, source_commit, blob_sha, report_raw,
                         _sha256(report_raw), decision_ref, stamp))
            con.executemany('INSERT INTO archived_snapshots VALUES(?,?,?,?)', archive)
            con.execute('INSERT INTO baseline_revisions VALUES(?,?,?,?,?,?,?,?)',
                        (revision, registry['observedOn'], source_commit, blob_sha,
                         digest(payload), payload, raw, stamp))
            con.commit()
        finally:
            con.close()
        result = BaselineStore(path).verify()
        return result
    except BaseException:
        path.unlink(missing_ok=True)
        raise


class BaselineStore:
    """Read interface for the loopback API plus explicit operator append."""
    def __init__(self, path):
        self.path = Path(path)

    def _meta(self, con):
        m = con.execute('SELECT * FROM baseline_meta WHERE singleton=1').fetchone()
        if m is None or not valid_id(m['workspace_id']) or not integer(m['anchor_revision'], 2):
            raise Invalid('Métadonnées baseline invalides')
        if not SHA.fullmatch(m['anchor_commit']) or not SHA.fullmatch(m['anchor_blob_sha']) or not DECISION.fullmatch(m['decision_ref']):
            raise Invalid('Provenance baseline invalide')
        report_raw = m['history_report']
        if _sha256(report_raw) != m['history_report_sha256'] or not HASH.fullmatch(m['history_report_sha256']):
            raise Invalid('Empreinte historique divergente')
        report = parse_json(report_raw)
        if (not isinstance(report, dict) or report.get('status') != 'BLOCKED' or report.get('expectedLatestRevision') != m['anchor_revision'] - 1
            or report.get('hashVerifiedCount') != report.get('snapshotCount') or report.get('missingRevisions') != []
            or not integer(report.get('validContinuousPrefix')) or not integer(report.get('firstBlockingRevision'), 1)
            or report['firstBlockingRevision'] != report['validContinuousPrefix'] + 1):
            raise Invalid('Rapport baseline incohérent')
        return m, report

    def _metadata(self, m, report):
        return {
            'mode': 'BASELINE_DISCONTINUOUS',
            'anchorRevision': m['anchor_revision'],
            'anchorSourceCommit': m['anchor_commit'],
            'anchorBlobSha': m['anchor_blob_sha'],
            'archivedThroughRevision': report['expectedLatestRevision'],
            'archivedSnapshotCount': report['snapshotCount'],
            'verifiedHistoricalPrefix': report['validContinuousPrefix'],
            'firstBlockingRevision': report['firstBlockingRevision'],
            'historyAuditSha256': m['history_report_sha256'],
            'decisionRef': m['decision_ref'],
        }

    def _continuity(self, con, m):
        count, low, high = con.execute('SELECT count(*),min(revision),max(revision) FROM baseline_revisions').fetchone()
        if count == 0 or low != m['anchor_revision'] or high - low + 1 != count:
            raise Invalid('Continuité numérique baseline invalide')
        first = con.execute('SELECT source_commit,blob_sha FROM baseline_revisions WHERE revision=?',(low,)).fetchone()
        if first['source_commit'] != m['anchor_commit'] or first['blob_sha'] != m['anchor_blob_sha']:
            raise Invalid('Provenance du premier instantané invalide')
        return high

    def baseline_metadata(self, workspace):
        if not valid_id(workspace):
            raise Invalid('Espace invalide')
        con = _open(self.path, True)
        try:
            m, report = self._meta(con)
            return self._metadata(m, report) if workspace == m['workspace_id'] else None
        finally:
            con.close()

    def _row(self, row, m, report):
        if row is None:
            return None
        registry, payload = _check_anchor(row['raw'], row['source_commit'], row['blob_sha'])
        if (payload != row['payload'] or digest(payload) != row['digest']
            or registry['revision'] != row['revision'] or registry['observedOn'] != row['observed_on']):
            raise Invalid('Intégrité de révision baseline invalide')
        return {'workspaceId': m['workspace_id'], 'revision': row['revision'],
                'observedOn': row['observed_on'], 'sourceCommit': row['source_commit'],
                'digest': row['digest'], 'importedAt': row['imported_at'],
                'registry': registry, 'baseline': self._metadata(m, report)}

    def get(self, workspace, revision=None):
        if not valid_id(workspace) or revision is not None and not integer(revision, 1):
            raise Invalid('Périmètre baseline invalide')
        con = _open(self.path, True)
        try:
            con.execute('BEGIN')
            m, report = self._meta(con)
            if workspace != m['workspace_id']:
                return None
            self._continuity(con, m)
            row = (con.execute('SELECT * FROM baseline_revisions ORDER BY revision DESC LIMIT 1').fetchone()
                   if revision is None else con.execute('SELECT * FROM baseline_revisions WHERE revision=?', (revision,)).fetchone())
            if row is None and (revision is None or revision == m['anchor_revision']):
                raise Invalid('Révision baseline manquante')
            return self._row(row, m, report)
        finally:
            con.close()

    def history(self, workspace):
        if not valid_id(workspace):
            raise Invalid('Espace baseline invalide')
        con = _open(self.path, True)
        try:
            con.execute('BEGIN')
            m, report = self._meta(con)
            if workspace != m['workspace_id']:
                return []
            self._continuity(con, m)
            rows = con.execute('SELECT * FROM baseline_revisions ORDER BY revision')
            out = []
            for row in rows:
                record = self._row(row, m, report)
                out.append({k: record[k] for k in ('revision','observedOn','sourceCommit','digest','importedAt')})
            return out
        finally:
            con.close()

    def append(self, *, source_file, source_commit, blob_sha, expected_current):
        if not integer(expected_current, 2):
            raise Invalid('Révision attendue invalide')
        con = _open(self.path)
        revision = None
        before = None
        try:
            con.execute('BEGIN IMMEDIATE')
            m, report = self._meta(con)
            self._continuity(con, m)
            current = con.execute('SELECT * FROM baseline_revisions ORDER BY revision DESC LIMIT 1').fetchone()
            checked = self._row(current, m, report)
            if checked is None:
                raise Invalid('Baseline absente')
            before = checked['revision']
            def journal(status, after, code=None):
                commit = source_commit if isinstance(source_commit, str) and SHA.fullmatch(source_commit) else None
                con.execute('INSERT INTO append_journal(attempted_revision,attempted_commit,status,before_revision,after_revision,error_code,occurred_at) VALUES(?,?,?,?,?,?,?)',
                            (revision, commit, status, before, after, code, now()))
            try:
                local = Path(source_file)
                if local.is_symlink() or not local.is_file():
                    raise Invalid('Source baseline invalide')
                raw = bounded(local, MAX_BYTES)
                registry, payload = _check_anchor(raw, source_commit, blob_sha)
                revision = registry['revision']
                if revision < m['anchor_revision']:
                    raise Conflict('Révision antérieure à la baseline')
                existing = con.execute('SELECT * FROM baseline_revisions WHERE revision=?', (revision,)).fetchone()
                if existing:
                    self._row(existing, m, report)
                    if existing['source_commit'] != source_commit or existing['blob_sha'] != blob_sha or existing['raw'] != raw:
                        raise Conflict('Révision baseline existante divergente')
                    journal('UNCHANGED', before);con.commit()
                    return {'status': 'UNCHANGED', 'revision': revision, 'currentRevision': before}
                if (expected_current != before or revision != before + 1
                    or registry['observedOn'] < checked['observedOn']
                    or con.execute('SELECT 1 FROM archived_snapshots WHERE source_commit=?', (source_commit,)).fetchone()
                    or con.execute('SELECT 1 FROM baseline_revisions WHERE source_commit=?', (source_commit,)).fetchone()):
                    raise Conflict('Continuité, date ou provenance baseline invalide')
                stamp = now()
                con.execute('INSERT INTO baseline_revisions VALUES(?,?,?,?,?,?,?,?)',
                            (revision, registry['observedOn'], source_commit, blob_sha,
                             digest(payload), payload, raw, stamp))
                journal('IMPORTED', revision);con.commit()
                return {'status': 'IMPORTED', 'revision': revision, 'currentRevision': revision}
            except (Invalid, Conflict, OSError) as exc:
                # A blocked revision must not mutate the stream. Record only the refusal.
                con.rollback();con.execute('BEGIN IMMEDIATE')
                # A concurrent writer may have advanced since rollback; report actual state.
                before = con.execute('SELECT max(revision) FROM baseline_revisions').fetchone()[0]
                journal('BLOCKED', before, 'CONFLICT' if isinstance(exc, Conflict) else 'INVALID_SOURCE')
                con.commit();raise
        finally:
            con.close()

    def verify(self):
        con = _open(self.path, True)
        try:
            con.execute('BEGIN')
            if [r[0] for r in con.execute('PRAGMA integrity_check')] != ['ok']:
                raise Invalid('Intégrité SQLite baseline invalide')
            m, original = self._meta(con)
            # Deep audit reconstruction from the byte-exact archive, never promote invalid snapshots.
            with tempfile.TemporaryDirectory() as directory:
                directory = Path(directory)
                entries = []; total = 0
                for row in con.execute('SELECT * FROM archived_snapshots ORDER BY source_commit'):
                    if not SHA.fullmatch(row['source_commit']) or not SHA.fullmatch(row['blob_sha']):
                        raise Invalid('Provenance archive invalide')
                    total += len(row['raw'])
                    if len(entries) >= MAX_HISTORY or len(row['raw']) > MAX_BYTES or total > MAX_TOTAL_BYTES:
                        raise Invalid('Archive historique trop volumineuse')
                    filename = row['source_commit'] + '.js'
                    (directory / filename).write_bytes(row['raw'])
                    entries.append({'revision': row['revision'], 'commit': row['source_commit'],
                                    'blobSha': row['blob_sha'], 'file': filename})
                manifest = directory / 'history.json'
                manifest.write_text(json.dumps({'schemaVersion':1,'expectedLatestRevision':original['expectedLatestRevision'],'entries':entries}))
                if audit_history(manifest) != original:
                    raise Invalid('Archive historique divergente')
            expected = m['anchor_revision']; previous_date = None; count = 0
            for row in con.execute('SELECT * FROM baseline_revisions ORDER BY revision'):
                record = self._row(row, m, original)
                if row['revision'] != expected or previous_date is not None and record['observedOn'] < previous_date:
                    raise Invalid('Continuité baseline invalide')
                if count == 0 and (row['source_commit'] != m['anchor_commit'] or row['blob_sha'] != m['anchor_blob_sha']):
                    raise Invalid('Premier instantané baseline divergent')
                expected += 1; count += 1; previous_date = record['observedOn']
            if count == 0:
                raise Invalid('Baseline vide')
            journal_current = m['anchor_revision']
            for j in con.execute('SELECT * FROM append_journal ORDER BY id'):
                if not integer(j['before_revision'], m['anchor_revision']) or not integer(j['after_revision'], m['anchor_revision']):
                    raise Invalid('Journal baseline invalide')
                if j['before_revision'] != journal_current:
                    raise Invalid('Continuité du journal baseline invalide')
                if j['status'] == 'IMPORTED' and (j['after_revision'] != j['before_revision'] + 1 or j['error_code'] is not None or j['attempted_revision'] != j['after_revision']):
                    raise Invalid('Journal import baseline invalide')
                if j['status'] in ('BLOCKED','UNCHANGED') and j['after_revision'] != j['before_revision']:
                    raise Invalid('Journal sans mutation incohérent')
                if j['status'] == 'BLOCKED' and j['error_code'] not in ('CONFLICT','INVALID_SOURCE') or j['status'] == 'UNCHANGED' and j['error_code'] is not None:
                    raise Invalid('Journal baseline incohérent')
                if j['status'] == 'IMPORTED':
                    recorded = con.execute('SELECT source_commit FROM baseline_revisions WHERE revision=?',(j['after_revision'],)).fetchone()
                    if recorded is None or recorded['source_commit'] != j['attempted_commit']:
                        raise Invalid('Provenance du journal baseline divergente')
                journal_current = j['after_revision']
            if journal_current != expected-1:
                raise Invalid('Dernière révision du journal baseline divergente')
            return {'status':'BASELINE_INTEGRITY_OK','workspaceId':m['workspace_id'],
                    'anchorRevision':m['anchor_revision'],'currentRevision':expected-1,
                    'baselineRevisions':count,'archivedSnapshots':original['snapshotCount'],
                    'baseline':self._metadata(m,original),'qualification':'NOT_GRANTED'}
        finally:
            con.close()


def main(argv=None):
    cli = argparse.ArgumentParser(description='Baseline isolée du registre portefeuille')
    cli.add_argument('--db', required=True)
    cmds = cli.add_subparsers(dest='cmd', required=True)
    init = cmds.add_parser('init')
    for arg in ('workspace','history-manifest','history-report','anchor-file','source-commit','blob-sha','decision-ref'):
        init.add_argument('--'+arg, required=True)
    init.add_argument('--accept-discontinuity', action='store_true', required=True)
    app = cmds.add_parser('append')
    for arg in ('source-file','source-commit','blob-sha'):
        app.add_argument('--'+arg, required=True)
    app.add_argument('--expected-current', type=int, required=True)
    cmds.add_parser('verify')
    serve = cmds.add_parser('serve');serve.add_argument('--credentials',required=True);serve.add_argument('--port',type=int,default=8088)
    args = cli.parse_args(argv)
    try:
        if args.cmd == 'init':
            result = initialize_baseline(args.db,workspace=args.workspace,history_manifest=args.history_manifest,history_report=args.history_report,anchor_file=args.anchor_file,source_commit=args.source_commit,blob_sha=args.blob_sha,decision_ref=args.decision_ref,accept_discontinuity=args.accept_discontinuity)
        elif args.cmd == 'append':
            result = BaselineStore(args.db).append(source_file=args.source_file,source_commit=args.source_commit,blob_sha=args.blob_sha,expected_current=args.expected_current)
        elif args.cmd == 'verify':
            result = BaselineStore(args.db).verify()
        else:
            from .api import create_server, load_credentials
            # When invoked with python -m, use the canonical module class accepted by API.
            from .baseline import BaselineStore as ImportableBaselineStore
            store = ImportableBaselineStore(args.db)
            store.verify()
            rights = [{'tokenSha256':h,'workspaceId':w,'client':c} for h,w,c in load_credentials(args.credentials)]
            server = create_server(store, rights, args.port)
            print('Service baseline local : http://127.0.0.1:'+str(server.server_port)+' ; historique discontinu', flush=True)
            try:server.serve_forever()
            except KeyboardInterrupt:pass
            finally:server.server_close()
            return 0
        print(json.dumps(result,ensure_ascii=False,indent=2));return 0
    except (Invalid, Conflict, OSError, sqlite3.Error):
        print(json.dumps({'status':'BLOCKED','qualification':'NOT_GRANTED'}),file=sys.stderr);return 1


if __name__ == '__main__':
    raise SystemExit(main())
