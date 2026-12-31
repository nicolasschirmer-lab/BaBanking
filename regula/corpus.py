"""Regula V0.4 — persistent documentary LEGI corpus, not legal certification."""
import argparse
import collections
import datetime as dt
from functools import wraps
import json
import os
from pathlib import Path
import sqlite3
import sys
import tarfile
import tempfile

from legi import (SCOPES, NON_SELECTABLE_STATES, MAX_COMPRESSED, analyze, archive_stamp, date, download,
                  read_archive, require, semantic_key, sha)

VERSION = 2
NOTICE = ('Corpus documentaire issu de deltas LEGI partiels. Une correspondance '
          'n’établit ni exhaustivité, ni opposabilité, ni applicabilité juridique. '
          'Aucune règle de production n’est activée.')

SCHEMA = """
CREATE TABLE archives(
  digest TEXT PRIMARY KEY, name TEXT NOT NULL, observed_at TEXT NOT NULL,
  evidence_json TEXT NOT NULL, members INTEGER NOT NULL, expanded_bytes INTEGER NOT NULL,
  article_count INTEGER NOT NULL, errors_json TEXT NOT NULL, removals_json TEXT NOT NULL,
  raw BLOB NOT NULL
);
CREATE INDEX archive_name ON archives(name, observed_at);
CREATE INDEX archive_time ON archives(observed_at);
CREATE TABLE observations(
  archive_digest TEXT NOT NULL REFERENCES archives(digest),
  path TEXT NOT NULL, id TEXT NOT NULL, cid TEXT NOT NULL, number TEXT NOT NULL,
  start TEXT NOT NULL, end TEXT NOT NULL, selectable INTEGER NOT NULL CHECK(selectable IN (0,1)), semantic_digest TEXT NOT NULL,
  xml_digest TEXT NOT NULL, article_json TEXT NOT NULL,
  PRIMARY KEY (archive_digest, path)
);
CREATE INDEX article_search ON observations(cid,number,start,end);
CREATE INDEX version_id ON observations(id);
"""

SYNC_SCHEMA = """
CREATE TABLE catalog_attempts(
  id INTEGER PRIMARY KEY AUTOINCREMENT, observed_at TEXT NOT NULL,
  source_url TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('OK','ERROR')),
  raw_digest TEXT, raw BLOB, manifest_json TEXT, error TEXT
);
CREATE INDEX catalog_time ON catalog_attempts(observed_at);
CREATE TABLE sync_runs(
  run_id TEXT PRIMARY KEY, catalog_id INTEGER NOT NULL REFERENCES catalog_attempts(id),
  started_at TEXT NOT NULL, finished_at TEXT, status TEXT NOT NULL,
  request_json TEXT NOT NULL, result_json TEXT NOT NULL
);
PRAGMA user_version=2;
"""

def canonical(obj):
    return json.dumps(obj,ensure_ascii=False,sort_keys=True,separators=(',',':'))

def semantic_digest(article):
    return sha(canonical(semantic_key(article)).encode('utf-8'))

def utc(value=None):
    if value is None: value=dt.datetime.now(dt.timezone.utc)
    if isinstance(value,str):
        value=dt.datetime.fromisoformat(value.replace('Z','+00:00'))
    require(isinstance(value,dt.datetime) and value.tzinfo is not None and value.utcoffset() is not None,'Horodatage avec fuseau requis')
    return value.astimezone(dt.timezone.utc).isoformat(timespec='microseconds').replace('+00:00','Z')

def read_bounded(path):
    with open(path,'rb') as f: data=f.read(MAX_COMPRESSED+1)
    require(0<len(data)<=MAX_COMPRESSED,'Archive vide ou trop volumineuse')
    return data

def stage_parse(name,raw,receipt=None):
    # Parse a private immutable copy of the exact bytes that will be persisted.
    archive_stamp(name)
    with tempfile.TemporaryDirectory(prefix='regula-corpus-') as d:
        path=Path(d)/name;path.write_bytes(raw)
        batch=read_archive(path,receipt)
    require(batch['evidence']['archiveSha256']==sha(raw),'Empreinte d’archive incohérente')
    return batch

def snapshot(fn):
    @wraps(fn)
    def wrapped(self,*args,**kwargs):
        self.db.execute('BEGIN')
        try:
            result=fn(self,*args,**kwargs)
            self.db.execute('COMMIT')
            return result
        except Exception:
            self.db.execute('ROLLBACK');raise
    return wrapped

class Corpus:
    def __init__(self,path,create=False,migrate=False):
        self.path=Path(path)
        require(not self.path.is_symlink(),'Lien symbolique de base interdit')
        created=False
        if not self.path.exists():
            require(create,'Base absente : importer une archive ou initialiser la base')
            self.path.parent.mkdir(parents=True,exist_ok=True)
            fd=os.open(self.path,os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600);os.close(fd);created=True
        self.db=sqlite3.connect(self.path,timeout=10,isolation_level=None)
        self.db.row_factory=sqlite3.Row
        try:
            self.db.execute('PRAGMA foreign_keys=ON')
            self.db.execute('PRAGMA trusted_schema=OFF')
            if created:
                self.db.executescript('BEGIN IMMEDIATE;'+SCHEMA+SYNC_SCHEMA+'COMMIT;')
            elif migrate and self.db.execute('PRAGMA user_version').fetchone()[0]==1:
                names={r['name'] for r in self.db.execute("SELECT name FROM sqlite_master WHERE type='table'")}
                require({'archives','observations'}<=names and not ({'catalog_attempts','sync_runs'}&names),'Schéma V1 inattendu : migration bloquée')
                require(self.db.execute('PRAGMA integrity_check').fetchone()[0]=='ok' and not self.db.execute('PRAGMA foreign_key_check').fetchone(),'Intégrité V1 compromise')
                self.db.executescript('BEGIN IMMEDIATE;'+SYNC_SCHEMA+'COMMIT;')
            require(self.db.execute('PRAGMA user_version').fetchone()[0]==VERSION,'Version de schéma inconnue ; migration explicite requise')
            names={r['name'] for r in self.db.execute("SELECT name FROM sqlite_master WHERE type='table'")}
            require({'archives','observations','catalog_attempts','sync_runs'}<=names,'Schéma absent/incomplet')
            self.db.execute('PRAGMA synchronous=FULL')
        except Exception:
            self.db.close();raise
    def close(self):self.db.close()
    def __enter__(self):return self
    def __exit__(self,*_):self.close()

    def ingest(self,path,receipt=None,observed_at=None):
        path=Path(path);name=path.name;archive_stamp(name)
        raw=read_bounded(path);digest=sha(raw)
        # Repeated input is idempotent and keeps its first observation timestamp.
        prior=self.db.execute('SELECT name,observed_at,raw,article_count,errors_json FROM archives WHERE digest=?',(digest,)).fetchone()
        if prior:
            require(prior['name']==name,'Même archive sous un nom différent : identité à vérifier')
            require(sha(prior['raw'])==digest,'Intégrité archive stockée compromise')
            return {'status':'DUPLICATE','digest':digest,'firstObservedAt':prior['observed_at'],'articles':prior['article_count'],'parseErrors':len(json.loads(prior['errors_json']))}
        batch=stage_parse(name,raw,receipt)
        self.db.execute('BEGIN IMMEDIATE')
        try:
            prior=self.db.execute('SELECT name,observed_at,raw,article_count,errors_json FROM archives WHERE digest=?',(digest,)).fetchone()
            if prior:
                require(prior['name']==name and sha(prior['raw'])==digest,'Identité de l’archive incohérente')
                self.db.execute('COMMIT')
                return {'status':'DUPLICATE','digest':digest,'firstObservedAt':prior['observed_at'],'articles':prior['article_count'],'parseErrors':len(json.loads(prior['errors_json']))}
            now=utc(observed_at)
            latest=self.db.execute('SELECT MAX(observed_at) FROM archives').fetchone()[0]
            require(latest is None or latest<=now,'Horloge d’observation antérieure au dernier import')
            name_conflict=bool(self.db.execute('SELECT 1 FROM archives WHERE name=? LIMIT 1',(name,)).fetchone())
            self.db.execute('INSERT INTO archives VALUES(?,?,?,?,?,?,?,?,?,?)',
                (digest,name,now,canonical(batch['evidence']),batch['members'],batch['expandedBytes'],len(batch['articles']),
                 canonical(batch['errors']),canonical(batch['deletions']),raw))
            for a in batch['articles']:
                self.db.execute('INSERT INTO observations VALUES(?,?,?,?,?,?,?,?,?,?,?)',
                    (digest,a['path'],a['id'],a['cid'],a['number'],a['start'],a['end'],int(a['documentarySelectable']),semantic_digest(a),a['xmlDigest'],canonical(a)))
            self.db.execute('COMMIT')
        except Exception:
            self.db.execute('ROLLBACK');raise
        return {'status':'IMPORTED_PARTIAL' if batch['errors'] else 'IMPORTED','digest':digest,'firstObservedAt':now,'articles':len(batch['articles']),
                'parseErrors':len(batch['errors']),'removals':len(batch['deletions']),'archiveNameConflict':name_conflict,'notice':NOTICE}

    def _conflict_names(self,when):
        return {r['name'] for r in self.db.execute('SELECT name FROM archives WHERE observed_at<=? GROUP BY name HAVING COUNT(*)>1',(when,))}
    def _archive_rows(self,when):
        return self.db.execute('SELECT digest,name,observed_at,evidence_json,members,expanded_bytes,article_count,errors_json,removals_json FROM archives WHERE observed_at<=? ORDER BY observed_at,digest',(when,)).fetchall()
    def _validated_article(self,r):
        a=json.loads(r['article_json'])
        require((a['id'],a['cid'],a['number'],a['start'],a['end'],a['path'],a['xmlDigest'],a['archive']['archiveSha256'])==
                (r['id'],r['cid'],r['number'],r['start'],r['end'],r['path'],r['xml_digest'],r['archive_digest']),'Index d’article incohérent')
        require(a['documentarySelectable']==(a['state'] not in NON_SELECTABLE_STATES) and int(a['documentarySelectable'])==r['selectable'] and sha(a['body'].encode())==a['textDigest'] and semantic_digest(a)==r['semantic_digest'],'Intégrité d’article compromise')
        if 'archive_evidence_json' in r.keys():require(a['archive']==json.loads(r['archive_evidence_json']),'Provenance d’article incohérente')
        return a
    @snapshot
    def stats(self,known_at=None):
        when=utc(known_at)
        arcs=self._archive_rows(when)
        counts=self.db.execute('''SELECT o.cid,COUNT(*) AS observations,COUNT(DISTINCT o.id) AS versions
          FROM observations o JOIN archives a ON a.digest=o.archive_digest WHERE a.observed_at<=? GROUP BY o.cid''',(when,)).fetchall()
        conflicts=self.db.execute('''SELECT COUNT(*) FROM (SELECT o.id FROM observations o JOIN archives a ON a.digest=o.archive_digest
          WHERE a.observed_at<=? GROUP BY o.id HAVING COUNT(DISTINCT o.semantic_digest)>1)''',(when,)).fetchone()[0]
        global_count=self.db.execute('SELECT COUNT(DISTINCT o.id) FROM observations o JOIN archives a ON a.digest=o.archive_digest WHERE a.observed_at<=?',(when,)).fetchone()[0]
        return {'notice':NOTICE,'asKnownAt':when,'archives':len(arcs),'archiveBytes':sum(json.loads(a['evidence_json'])['compressedBytes'] for a in arcs),
                'versionIds':global_count,'observations':sum(r['observations'] for r in counts),
                'nonSelectableObservations':self.db.execute('SELECT COUNT(*) FROM observations o JOIN archives a ON a.digest=o.archive_digest WHERE a.observed_at<=? AND o.selectable=0',(when,)).fetchone()[0],
                'byCode':{cid:{'versions':next((r['versions'] for r in counts if r['cid']==cid),0),'observations':next((r['observations'] for r in counts if r['cid']==cid),0)} for cid in SCOPES},
                'conflictingIds':conflicts,'conflictingArchiveNames':sorted(self._conflict_names(when)),
                'parseErrors':sum(len(json.loads(a['errors_json'])) for a in arcs),'coverage':'PARTIAL_DELTAS_ONLY',
                'archivesObserved':[{'name':a['name'],'digest':a['digest'],'observedAt':a['observed_at'],'versionsInDelta':a['article_count'],'origin':json.loads(a['evidence_json'])['origin']} for a in arcs]}

    def _relevant(self,cid,number,when,event_date=None):
        require(cid in SCOPES,'Code hors périmètre')
        require(isinstance(number,str) and number.strip() and len(number)<=100,'Numéro d’article invalide')
        where='o.cid=? AND o.number=? AND a.observed_at<=?'
        params=[cid,number,when]
        if event_date is not None:
            date(event_date);where+=' AND o.selectable=1 AND o.start<=? AND ?<o.end';params += [event_date,event_date]
        # Retrieve ALL observations of the relevant version IDs, including
        # contradictory date ranges/renumberings in other archived snapshots.
        sql=f'''WITH wanted AS (SELECT DISTINCT o.id FROM observations o JOIN archives a ON a.digest=o.archive_digest WHERE {where})
          SELECT o.*,a.name AS archive_name,a.observed_at,a.evidence_json AS archive_evidence_json FROM observations o JOIN archives a ON a.digest=o.archive_digest
          JOIN wanted w ON w.id=o.id WHERE a.observed_at<=? ORDER BY a.observed_at,o.archive_digest,o.path'''
        return self.db.execute(sql,(*params,when)).fetchall()
    def _group(self,rows,conflict_names):
        groups=collections.defaultdict(dict)
        for r in rows:
            a=self._validated_article(r)
            variants=groups[r['id']]
            variant=variants.setdefault(r['semantic_digest'],{'article':a,'observations':[]})
            variant['observations'].append({'archiveName':r['archive_name'],'archiveSha256':r['archive_digest'],'observedAt':r['observed_at'],'xmlDigest':r['xml_digest'],'path':r['path'],
                'archiveNameConflict':r['archive_name'] in conflict_names})
        return [{'id':aid,'conflict':len(variants)>1,'variants':list(variants.values())} for aid,variants in sorted(groups.items())]
    @snapshot
    def history(self,cid,number,known_at=None):
        when=utc(known_at); rows=self._relevant(cid,number,when)
        groups=self._group(rows,self._conflict_names(when))
        return {'notice':NOTICE,'cid':cid,'number':number,'asKnownAt':when,'versions':groups,'coverage':'PARTIAL_DELTAS_ONLY'}
    @snapshot
    def lookup(self,cid,number,event_date,known_at=None):
        when=utc(known_at)
        rows=self._relevant(cid,number,when,event_date)
        groups=self._group(rows,self._conflict_names(when))
        result={'notice':NOTICE,'cid':cid,'number':number,'documentDate':event_date,'asKnownAt':when,'legalApplicabilityConfirmed':False,'activatesRule':False,'coverage':'PARTIAL_DELTAS_ONLY'}
        if not groups:
            return {**result,'status':'INDETERMINATE','reason':'NO_OBSERVED_VERSION','versions':[]}
        if any(o['archiveNameConflict'] for g in groups for v in g['variants'] for o in v['observations']):
            return {**result,'status':'INDETERMINATE','reason':'ARCHIVE_NAME_CONFLICT','versions':groups}
        if any(g['conflict'] for g in groups):
            return {**result,'status':'INDETERMINATE','reason':'VERSION_CONFLICT','versions':groups}
        if len(groups)!=1:
            return {**result,'status':'INDETERMINATE','reason':'OVERLAPPING_VERSIONS','versions':groups}
        return {**result,'status':'DOCUMENTARY_MATCH','reason':None,'version':groups[0]}

    @snapshot
    def changes(self,from_day,to_day,known_at=None):
        when=utc(known_at);conflict_names=self._conflict_names(when);batches=[];omitted=[]
        for arc in self._archive_rows(when):
            if arc['name'] in conflict_names:
                omitted.append({'archiveName':arc['name'],'archiveSha256':arc['digest'],'reason':'ARCHIVE_NAME_CONFLICT'});continue
            articles=[self._validated_article(r) for r in self.db.execute('SELECT * FROM observations WHERE archive_digest=? ORDER BY path',(arc['digest'],))]
            require(all(a['archive']==json.loads(arc['evidence_json']) for a in articles),'Provenance d’article incohérente')
            batches.append({'evidence':json.loads(arc['evidence_json']),'members':arc['members'],'expandedBytes':arc['expanded_bytes'],
                            'articles':articles,'errors':json.loads(arc['errors_json']),'deletions':json.loads(arc['removals_json'])})
        r=analyze(batches,from_day,to_day)
        return {**r,'asKnownAt':when,'coverage':'PARTIAL_DELTAS_ONLY','omittedArchives':omitted,'notice':NOTICE+' '+r['notice']}

    def verify(self,deep=False):
        self.db.execute('BEGIN')
        try:
            require(self.db.execute('PRAGMA integrity_check').fetchone()[0]=='ok','Intégrité SQLite compromise')
            require(not self.db.execute('PRAGMA foreign_key_check').fetchone(),'Clé étrangère incohérente')
            counts={'archives':0,'observations':0,'deep':deep}
            for arc in self.db.execute('SELECT * FROM archives ORDER BY digest'):
                raw=arc['raw'];e=json.loads(arc['evidence_json'])
                require(sha(raw)==arc['digest'] and len(raw)==e['compressedBytes'] and e['archiveSha256']==arc['digest'] and e['archiveName']==arc['name'],'Intégrité archive compromise')
                rows=self.db.execute('SELECT * FROM observations WHERE archive_digest=? ORDER BY path',(arc['digest'],)).fetchall()
                arts=[self._validated_article(r) for r in rows]
                require(len(rows)==arc['article_count'],'Nombre d’observations incohérent')
                require(all(a['archive']==e for a in arts),'Provenance d’article incohérente')
                if deep:
                    extracted=stage_parse(arc['name'],raw)
                    actual=[(a['path'],a['xmlDigest'],semantic_digest(a),a['references']) for a in arts]
                    expected=sorted((a['path'],a['xmlDigest'],semantic_digest(a),a['references']) for a in extracted['articles'])
                    require(actual==expected and extracted['errors']==json.loads(arc['errors_json']) and extracted['deletions']==json.loads(arc['removals_json']) and extracted['members']==arc['members'] and extracted['expandedBytes']==arc['expanded_bytes'],'Relecture d’archive divergente')
                counts['archives']+=1;counts['observations']+=len(rows)
            self.db.execute('COMMIT')
            return {'status':'INTEGRITY_OK',**counts,'notice':'Contrôle d’intégrité local, non probant face à un administrateur.'}
        except Exception:
            self.db.execute('ROLLBACK');raise

    def backup(self,destination):
        dest=Path(destination);require(not dest.exists() and not dest.is_symlink(),'Destination de sauvegarde existante')
        dest.parent.mkdir(parents=True,exist_ok=True)
        fd,tmp=tempfile.mkstemp(prefix='.backup-',dir=dest.parent);os.close(fd)
        try:
            target=sqlite3.connect(tmp)
            try:
                self.db.backup(target)
                require(target.execute('PRAGMA integrity_check').fetchone()[0]=='ok','Sauvegarde SQLite invalide')
                require(target.execute('PRAGMA user_version').fetchone()[0]==VERSION,'Version de sauvegarde incohérente')
                require(not target.execute('PRAGMA foreign_key_check').fetchone(),'Sauvegarde avec clés étrangères incohérentes')
            finally:target.close()
            os.link(tmp,dest)
        finally:os.unlink(tmp)
        return {'status':'BACKUP_CREATED','path':str(dest),'bytes':dest.stat().st_size}

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--db',type=Path,default=Path('.regula/corpus.sqlite3'))
    sub=parser.add_subparsers(dest='command',required=True)
    sub.add_parser('init');sub.add_parser('migrate')
    i=sub.add_parser('ingest');i.add_argument('--local',action='append',default=[],type=Path);i.add_argument('--download',action='append',default=[]);i.add_argument('--directory',type=Path,default=Path('.regula/legi'))
    s=sub.add_parser('stats');s.add_argument('--known-at')
    for command in ('history','lookup'):
        p=sub.add_parser(command);p.add_argument('--code',required=True,choices=SCOPES);p.add_argument('--article',required=True);p.add_argument('--known-at')
        if command=='lookup':p.add_argument('--date',required=True)
    c=sub.add_parser('changes');c.add_argument('--from',dest='from_day',required=True);c.add_argument('--to',dest='to_day',required=True);c.add_argument('--known-at')
    v=sub.add_parser('verify');v.add_argument('--deep',action='store_true')
    b=sub.add_parser('backup');b.add_argument('--destination',required=True,type=Path)
    args=parser.parse_args();code=0
    with Corpus(args.db,create=args.command in ('init','ingest'),migrate=args.command=='migrate') as corpus:
        if args.command in ('init','migrate'):r=corpus.stats()
        elif args.command=='ingest':
            require(1<=len(args.local)+len(args.download)<=10,'Entre un et dix deltas par import')
            events=[]
            for name in args.download:
                path,receipt=download(name,args.directory);events.append(corpus.ingest(path,receipt))
            for path in args.local:events.append(corpus.ingest(path))
            r={'imports':events,'summary':corpus.stats()}
            if any(e.get('parseErrors') or e.get('archiveNameConflict') for e in events) or r['summary']['conflictingIds'] or r['summary']['conflictingArchiveNames']:code=2
        elif args.command=='stats':r=corpus.stats(args.known_at)
        elif args.command=='history':r=corpus.history(args.code,args.article,args.known_at)
        elif args.command=='lookup':
            r=corpus.lookup(args.code,args.article,args.date,args.known_at);code=2 if r['status']=='INDETERMINATE' else 0
        elif args.command=='changes':
            r=corpus.changes(args.from_day,args.to_day,args.known_at)
            if r['omittedArchives'] or r['counts']['conflictingIds'] or any(b['errors'] for b in r['batches']):code=2
        elif args.command=='verify':r=corpus.verify(args.deep)
        else:r=corpus.backup(args.destination)
    print(json.dumps(r,ensure_ascii=False,indent=2));return code
if __name__=='__main__':
    try:sys.exit(main())
    except (ValueError,OSError,sqlite3.Error,tarfile.TarError,KeyError,TypeError) as e:
        print('Regula Corpus : '+str(e),file=sys.stderr);sys.exit(1)
