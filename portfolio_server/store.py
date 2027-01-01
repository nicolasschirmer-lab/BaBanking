"""PORT-003 — private, versioned SQLite portfolio repository."""
from __future__ import annotations
import datetime as dt
import hashlib
import json
import os
import re
import sqlite3
from pathlib import Path

SCHEMA_VERSION = 2
MAX_BYTES = 8_000_000
MAX_INT = 2**53 - 1
REPO = "nicolasschirmer-lab/BaBanking"
ID = re.compile(r"[a-z0-9][a-z0-9-]{0,63}")
REF = re.compile(r"[A-Z0-9][A-Z0-9-]{0,49}")
SHA = re.compile(r"[0-9a-f]{40}")
SOURCE = re.compile(r"https://github\.com/nicolasschirmer-lab/(?:BaBanking|nicolas-schirmer-pro|citadel|modelion|sentinelle|atlas|nexus|regula|mercure|factelia)/(?:issues(?:/\d+)?|pull/\d+|blob/[0-9a-f]{40}/[A-Za-z0-9_.\/-]+|commit/[0-9a-f]{40})")
JOURNAL_SCHEMA = """
CREATE TABLE sync_runs(
 id TEXT PRIMARY KEY, workspace_id TEXT NOT NULL, manifest_sha256 TEXT NOT NULL CHECK(length(manifest_sha256)=64),
 started_at TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('IMPORTED','UNCHANGED','BLOCKED')),
 before_revision INTEGER, after_revision INTEGER, imported_count INTEGER NOT NULL CHECK(imported_count>=0), error_code TEXT
);
"""
SCHEMA = """
CREATE TABLE workspaces(id TEXT PRIMARY KEY, created_at TEXT NOT NULL);
CREATE TABLE revisions(
 workspace_id TEXT NOT NULL REFERENCES workspaces(id),
 revision INTEGER NOT NULL CHECK(revision>0), observed_on TEXT NOT NULL,
 source_commit TEXT NOT NULL, digest TEXT NOT NULL CHECK(length(digest)=64),
 payload TEXT NOT NULL, imported_at TEXT NOT NULL,
 PRIMARY KEY(workspace_id,revision)
);
""" + JOURNAL_SCHEMA
class Invalid(ValueError): pass
class Conflict(ValueError): pass
def valid_id(v): return isinstance(v,str) and ID.fullmatch(v) is not None
def integer(v,minimum=0): return type(v) is int and minimum<=v<=MAX_INT
def text(v,n): return isinstance(v,str) and 0<len(v.strip()) and len(v)<=n and "\x00" not in v
def date(v):
    try:return isinstance(v,str) and dt.date.fromisoformat(v).isoformat()==v
    except (ValueError,TypeError):return False
def source(v):
    return isinstance(v,str) and SOURCE.fullmatch(v) is not None and not any(x in ('.','..') for x in v.split('/'))
def exact(v,needed,optional=()):
    return isinstance(v,dict) and set(needed)<=set(v)<=set(needed)|set(optional)
def validate_registry(x):
    if not exact(x,('schemaVersion','revision','observedOn','projects')) or type(x['schemaVersion']) is not int or x['schemaVersion']!=1 or not integer(x['revision'],1) or not date(x['observedOn']) or not isinstance(x['projects'],list) or len(x['projects'])>500:
        raise Invalid("Registre invalide")
    ids=set()
    for p in x['projects']:
        if not exact(p,('id','name','coverage','items','source'),('priorityRank',)) or not valid_id(p['id']) or p['id'] in ids or not text(p['name'],100) or p['coverage'] not in ('documented','to_consolidate') or not isinstance(p['items'],list) or len(p['items'])>5000 or (p['coverage']=='documented')!=bool(p['items']) or (p['source'] is not None and not source(p['source'])) or (p['coverage']=='documented' and p['source'] is None):
            raise Invalid("Projet invalide")
        if 'priorityRank' in p and not integer(p['priorityRank'],1): raise Invalid('Priorité projet invalide')
        ids.add(p['id']); refs=set()
        for i in p['items']:
            if not exact(i,('ref','title','priority','status','source'),('criteria','sourceMissing','lastSourceStatus','roadmapSprint','roadmapLabel','owner','evidence','auditAcceptance','technicalRecommendation','parent')) or not isinstance(i['ref'],str) or not REF.fullmatch(i['ref']) or i['ref'] in refs or not text(i['title'],1000) or not text(i['status'],300) or i['priority'] not in (None,'P0','P1','P2','P3') or not source(i['source']):
                raise Invalid("Élément de backlog invalide")
            if 'criteria' in i and not text(i['criteria'],1000): raise Invalid("Critère invalide")
            if 'sourceMissing' in i and (i['sourceMissing'] is not True or not text(i.get('lastSourceStatus'),300)):raise Invalid("Absence source invalide")
            if 'lastSourceStatus' in i and i.get('sourceMissing') is not True:raise Invalid("Dernier état sans absence")
            if 'roadmapSprint' in i and not integer(i['roadmapSprint'],0): raise Invalid("Sprint invalide")
            if 'roadmapLabel' in i and (not isinstance(i['roadmapLabel'],str) or not re.fullmatch(r'(?:R[0-9]{1,3}|S[0-9]{1,3}(?:-S[0-9]{1,3})?|transverse)',i['roadmapLabel'])): raise Invalid("Libellé de roadmap invalide")
            if 'owner' in i and not text(i['owner'],100): raise Invalid("Responsable invalide")
            if 'auditAcceptance' in i and not text(i['auditAcceptance'],1000): raise Invalid("Critère audit invalide")
            if 'evidence' in i and not (source(i['evidence']) or isinstance(i['evidence'],str) and re.fullmatch(r"https://github\.com/nicolasschirmer-lab/(?:BaBanking|nicolas-schirmer-pro|citadel|modelion|sentinelle|atlas|nexus|regula|mercure|factelia)/actions/runs/\d+",i['evidence'])): raise Invalid("Preuve invalide")
            if 'technicalRecommendation' in i:
                r=i['technicalRecommendation']
                if not exact(r,('title','priority','roadmapSprint','criteria','source')) or not text(r['title'],1000) or r['priority'] not in ('P0','P1','P2','P3') or not integer(r['roadmapSprint'],1) or not text(r['criteria'],1000) or not source(r['source']): raise Invalid("Préconisation invalide")
            if 'parent' in i and (not isinstance(i['parent'],str) or not REF.fullmatch(i['parent']) or i['parent']==i['ref']): raise Invalid('Parent invalide')
            refs.add(i['ref'])
        if any('parent' in i and i['parent'] not in refs for i in p['items']): raise Invalid('Parent absent')
    return x
def no_duplicates(pairs):
    out={}
    for k,v in pairs:
        if k in out: raise Invalid("Clé JSON dupliquée")
        out[k]=v
    return out
def parse_json(s):
    try:return json.loads(s,object_pairs_hook=no_duplicates,parse_constant=lambda _: (_ for _ in ()).throw(Invalid("Constante JSON invalide")))
    except (ValueError,TypeError,RecursionError) as e:raise Invalid("JSON invalide") from e
def read_registry(path):
    with Path(path).open("rb") as f: data=f.read(MAX_BYTES+1)
    return parse_registry_bytes(data)
def parse_registry_bytes(data):
    if len(data)>MAX_BYTES: raise Invalid("Fichier trop volumineux")
    try:s=data.decode('utf-8')
    except UnicodeError as e:raise Invalid("Encodage invalide") from e
    m=re.fullmatch(r"//[^\r\n]*\r?\nexport const portfolioRegistry = (\{[\s\S]*\});\s*",s)
    return validate_registry(parse_json(m.group(1) if m else s))
def canonical(x):
    payload=json.dumps(validate_registry(x),ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False)
    if len(payload.encode('utf-8'))>MAX_BYTES:raise Invalid("Registre trop volumineux")
    return payload
def digest(payload): return hashlib.sha256(payload.encode('utf-8')).hexdigest()
def now():return dt.datetime.now(dt.timezone.utc).isoformat(timespec='microseconds').replace('+00:00','Z')
def open_db(path,readonly=False):
    uri=Path(path).resolve().as_uri()+'?mode='+('ro' if readonly else 'rw')
    con=sqlite3.connect(uri,uri=True,timeout=5,isolation_level=None)
    con.row_factory=sqlite3.Row
    try:
        con.execute('PRAGMA foreign_keys=ON')
        if readonly:con.execute('PRAGMA query_only=ON')
        if con.execute('PRAGMA user_version').fetchone()[0]!=SCHEMA_VERSION:raise Invalid("Schéma SQLite inconnu")
        return con
    except BaseException:con.close();raise
def migrate_db(path):
    # Explicit, transactional v1 -> v2 only; never creates a missing database.
    con=sqlite3.connect(Path(path).resolve().as_uri()+'?mode=rw',uri=True,isolation_level=None,timeout=5)
    try:
        con.execute('BEGIN IMMEDIATE')
        version=con.execute('PRAGMA user_version').fetchone()[0]
        if version==SCHEMA_VERSION:
            con.rollback();return {'status':'UNCHANGED','schemaVersion':version}
        if version!=1:raise Invalid("Schéma SQLite inconnu")
        con.execute(JOURNAL_SCHEMA)
        con.execute('PRAGMA user_version=2')
        con.commit();return {'status':'MIGRATED','schemaVersion':2}
    except BaseException:con.rollback();raise
    finally:con.close()
def init_db(path):
    path=Path(path)
    fd=os.open(path,os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600);os.close(fd)
    try:
        con=sqlite3.connect(path)
        try:
            con.executescript('BEGIN IMMEDIATE;'+SCHEMA+f'PRAGMA user_version={SCHEMA_VERSION};COMMIT;')
        finally:con.close()
    except BaseException:
        path.unlink(missing_ok=True);raise
def read_row(row):
    if row is None:return None
    payload=row['payload'];x=validate_registry(parse_json(payload))
    if digest(payload)!=row['digest'] or canonical(x)!=payload or x['revision']!=row['revision'] or x['observedOn']!=row['observed_on'] or SHA.fullmatch(row['source_commit']) is None:raise Invalid("Intégrité de révision invalide")
    return {'workspaceId':row['workspace_id'],'revision':row['revision'],'observedOn':row['observed_on'],'sourceCommit':row['source_commit'],'digest':row['digest'],'importedAt':row['imported_at'],'registry':x}
class Store:
    def __init__(self,path):self.path=Path(path)
    def import_registry(self,workspace,x,source_commit,expected_current):
        if not valid_id(workspace) or not isinstance(source_commit,str) or not SHA.fullmatch(source_commit) or not integer(expected_current):raise Invalid("Contexte import invalide")
        payload=canonical(x);h=digest(payload);revision=x['revision']
        con=open_db(self.path)
        try:
            con.execute('BEGIN IMMEDIATE')
            existing=con.execute('SELECT * FROM revisions WHERE workspace_id=? AND revision=?',(workspace,revision)).fetchone()
            current=con.execute('SELECT * FROM revisions WHERE workspace_id=? ORDER BY revision DESC LIMIT 1',(workspace,)).fetchone()
            if existing is not None:
                saved=read_row(existing)
                if saved['digest']!=h:raise Conflict("Même révision, contenu différent")
                con.commit();return {'status':'DUPLICATE','revision':revision,'currentRevision':current['revision'],'digest':h}
            cr=current['revision'] if current else 0
            if cr!=expected_current or revision!=cr+1:raise Conflict("Révision attendue ou continuité invalide")
            if current and read_row(current)['observedOn']>x['observedOn']:raise Conflict("Date de source régressive")
            stamp=now()
            if current is None:con.execute('INSERT INTO workspaces VALUES(?,?)',(workspace,stamp))
            con.execute('INSERT INTO revisions VALUES(?,?,?,?,?,?,?)',(workspace,revision,x['observedOn'],source_commit,h,payload,stamp))
            con.commit();return {'status':'IMPORTED','revision':revision,'currentRevision':revision,'digest':h}
        except BaseException:con.rollback();raise
        finally:con.close()
    def get(self,workspace,revision=None):
        if not valid_id(workspace) or revision is not None and not integer(revision,1):raise Invalid("Périmètre invalide")
        con=open_db(self.path,True)
        try:
            row=con.execute('SELECT * FROM revisions WHERE workspace_id=? ORDER BY revision DESC LIMIT 1',(workspace,)).fetchone() if revision is None else con.execute('SELECT * FROM revisions WHERE workspace_id=? AND revision=?',(workspace,revision)).fetchone()
            return read_row(row)
        finally:con.close()
    def history(self,workspace):
        if not valid_id(workspace):raise Invalid("Périmètre invalide")
        con=open_db(self.path,True)
        try:
            return [{'revision':r['revision'],'observedOn':r['observed_on'],'sourceCommit':r['source_commit'],'digest':r['digest'],'importedAt':r['imported_at']} for r in con.execute('SELECT revision,observed_on,source_commit,digest,imported_at FROM revisions WHERE workspace_id=? ORDER BY revision',(workspace,))]
        finally:con.close()
    def verify(self):
        con=open_db(self.path,True)
        try:
            if [r[0] for r in con.execute('PRAGMA integrity_check')]!=['ok'] or list(con.execute('PRAGMA foreign_key_check')):raise Invalid("Intégrité SQLite invalide")
            workspaces=list(con.execute('SELECT id FROM workspaces ORDER BY id'));count=0
            for w in workspaces:
                expected=1;seen=None
                for row in con.execute('SELECT * FROM revisions WHERE workspace_id=? ORDER BY revision',(w['id'],)):
                    record=read_row(row)
                    if record['revision']!=expected or seen is not None and record['observedOn']<seen:raise Invalid("Historique incohérent")
                    expected+=1;seen=record['observedOn'];count+=1
                if expected==1:raise Invalid("Espace sans révision")
            runs=list(con.execute('SELECT * FROM sync_runs'))
            for r in runs:
                if not valid_id(r['workspace_id']) or not re.fullmatch(r'[0-9a-f]{64}',r['manifest_sha256']):raise Invalid("Journal invalide")
                before,after,n=r['before_revision'],r['after_revision'],r['imported_count']
                if not integer(n) or (r['status']=='BLOCKED' and (n!=0 or before is not None or after is not None or r['error_code'] not in ('INVALID_SOURCE','CONFLICT'))) or (r['status']!='BLOCKED' and (not integer(before) or not integer(after) or after-before!=n or r['error_code'] is not None or (n>0)!=(r['status']=='IMPORTED'))):raise Invalid("Journal incohérent")
            return {'status':'INTEGRITY_OK','workspaces':len(workspaces),'revisions':count,'syncRuns':len(runs),'schemaVersion':SCHEMA_VERSION}
        finally:con.close()
    def backup(self,destination):
        dest=Path(destination);fd=os.open(dest,os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600);os.close(fd)
        try:
            src=open_db(self.path,True)
            try:
                target=sqlite3.connect(dest)
                try:src.backup(target)
                finally:target.close()
            finally:src.close()
            return Store(dest).verify()
        except BaseException:dest.unlink(missing_ok=True);raise
