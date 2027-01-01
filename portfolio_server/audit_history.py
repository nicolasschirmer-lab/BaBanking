"""PORT-ANO-002 — read-only preflight of verified Git registry snapshots.

No database access, no source modification, no canonical selection of divergent
revisions. A manifest is trusted only as an operator's asserted Git inventory;
matching blob IDs prove byte integrity, not commit signatures or completeness.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from collections import defaultdict
from pathlib import Path

from .store import MAX_BYTES, SHA, Invalid, exact, integer, parse_json, parse_registry_bytes
from .sync import bounded, git_blob

MAX_HISTORY = 1000
MAX_TOTAL_BYTES = 64_000_000


def audit_history(manifest_path):
    path = Path(manifest_path)
    manifest = parse_json(bounded(path, 1_000_000))
    if (not exact(manifest, ('schemaVersion', 'expectedLatestRevision', 'entries'))
        or type(manifest['schemaVersion']) is not int or manifest['schemaVersion'] != 1
        or not integer(manifest['expectedLatestRevision'], 1) or manifest['expectedLatestRevision'] > MAX_HISTORY
        or not isinstance(manifest['entries'], list) or not 1 <= len(manifest['entries']) <= MAX_HISTORY):
        raise Invalid('Manifeste historique invalide')
    expected = manifest['expectedLatestRevision']
    parent = path.resolve().parent
    records, seen_commits, seen_files, total = [], set(), set(), 0
    by_revision = defaultdict(list)

    for entry in manifest['entries']:
        if (not exact(entry, ('revision', 'commit', 'blobSha', 'file'))
            or not integer(entry['revision'], 1) or entry['revision'] > expected
            or not all(isinstance(entry[k], str) and SHA.fullmatch(entry[k]) for k in ('commit', 'blobSha'))
            or not isinstance(entry['file'], str) or not re.fullmatch(r'[A-Za-z0-9_-]+\.(?:json|js)', entry['file'])
            or entry['commit'] in seen_commits or entry['file'] in seen_files):
            raise Invalid('Entrée de manifeste historique invalide')
        seen_commits.add(entry['commit'])
        seen_files.add(entry['file'])
        record = {k: entry[k] for k in ('revision', 'commit', 'blobSha')}
        record.update(hashVerified=False, schemaValid=False, observedOn=None, error=None)
        try:
            candidate = parent / entry['file']
            if candidate.is_symlink() or not candidate.is_file():
                raise OSError('Source non régulière')
            data = bounded(candidate, MAX_BYTES)
        except (OSError, Invalid):
            record['error'] = 'SOURCE_UNREADABLE_OR_TOO_LARGE'
        else:
            total += len(data)
            if total > MAX_TOTAL_BYTES:
                raise Invalid('Historique trop volumineux')
            if git_blob(data) != entry['blobSha']:
                record['error'] = 'BLOB_MISMATCH'
            else:
                record['hashVerified'] = True
                try:
                    registry = parse_registry_bytes(data)
                    if registry['revision'] != entry['revision']:
                        record['error'] = 'REVISION_MISMATCH'
                    else:
                        record.update(schemaValid=True, observedOn=registry['observedOn'])
                except Invalid:
                    record['error'] = 'INVALID_REGISTRY_SCHEMA'
        records.append(record)
        by_revision[entry['revision']].append(record)

    distinct_revision_count = len(by_revision)
    missing, divergent, identical_duplicates, invalid_revisions, date_regressions = [], [], [], [], []
    usable_prefix = 0
    previous_date = None
    blocked = False
    for revision in range(1, expected + 1):
        rows = by_revision[revision]
        if not rows:
            missing.append(revision)
        hashes = sorted({row['blobSha'] for row in rows})
        if len(hashes) > 1:
            divergent.append({'revision': revision, 'variants': len(hashes), 'commits': sorted(row['commit'] for row in rows)})
        elif len(rows) > 1:
            identical_duplicates.append(revision)
        invalid = any(not row['schemaValid'] or not row['hashVerified'] for row in rows)
        if invalid:
            invalid_revisions.append(revision)
        good = bool(rows) and len(hashes) == 1 and not invalid
        if good:
            date = rows[0]['observedOn']
            if previous_date is not None and date < previous_date:
                date_regressions.append(revision)
                good = False
            previous_date = date if good else None
        else:
            previous_date = None
        if not good:
            blocked = True
        if not blocked:
            usable_prefix = revision

    return {
        'schemaVersion': 1,
        'status': 'BLOCKED' if blocked else 'READY_FOR_SYNC_REVIEW',
        'expectedLatestRevision': expected,
        'snapshotCount': len(records),
        'distinctRevisionCount': distinct_revision_count,
        'hashVerifiedCount': sum(row['hashVerified'] for row in records),
        'schemaValidCount': sum(row['schemaValid'] for row in records),
        'firstBlockingRevision': usable_prefix + 1 if blocked else None,
        'validContinuousPrefix': usable_prefix,
        'missingRevisions': missing,
        'divergentRevisions': divergent,
        'identicalDuplicateRevisions': identical_duplicates,
        'invalidRevisions': invalid_revisions,
        'dateRegressions': date_regressions,
        'entries': sorted(records, key=lambda row: (row['revision'], row['commit'])),
        'authorization': 'NOT_GRANTED',
    }


def main(argv=None):
    cli = argparse.ArgumentParser(description='Audit historique du registre, lecture seule')
    cli.add_argument('--manifest', required=True)
    args = cli.parse_args(argv)
    try:
        result = audit_history(args.manifest)
    except (Invalid, OSError):
        print(json.dumps({'status': 'INVALID_MANIFEST', 'authorization': 'NOT_GRANTED'}), file=sys.stderr)
        return 1
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0 if result['status'] == 'READY_FOR_SYNC_REVIEW' else 2


if __name__ == '__main__':
    raise SystemExit(main())
