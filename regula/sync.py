"""Regula V0.5 — discovery and bounded incremental synchronization of DILA LEGI."""
import argparse
import collections
from contextlib import contextmanager
import datetime as dt
import fcntl
from html.parser import HTMLParser
import json
import os
from pathlib import Path
import re
import sqlite3
import sys
import tarfile
import tempfile
import urllib.request
from uuid import uuid4
from zoneinfo import ZoneInfo

from corpus import Corpus, canonical, utc, NOTICE
from legi import BASE, ARCHIVE_RE, MAX_COMPRESSED, NoRedirect, archive_stamp, date, download, require, sha

MAX_INDEX=2*1024**2
MAX_FILES=5
MAX_WINDOW_DAYS=366
PARIS=ZoneInfo('Europe/Paris')
TITLE='Index of /OPENDATA/LEGI'
EVENT='regula.corpus.sync.completed.v1'
GLOBAL_RE=re.compile(r'Freemium_legi_global_\d{8}-\d{6}\.tar\.gz\Z')

class IndexParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True);self.links=[];self.title=[];self.in_title=False
    def handle_starttag(self,tag,attrs):
        if tag=='title':self.in_title=True
        if tag=='a':
            href=next((v for k,v in attrs if k=='href'),None)
            if href:self.links.append(href)
    def handle_endtag(self,tag):
        if tag=='title':self.in_title=False
    def handle_data(self,data):
        if self.in_title:self.title.append(data)

def parse_index(raw):
    require(isinstance(raw,bytes) and 0<len(raw)<=MAX_INDEX,'Catalogue vide ou trop volumineux')
    p=IndexParser();p.feed(raw.decode('latin-1'));p.close()
    require(''.join(p.title).strip()==TITLE,'Titre de catalogue inattendu')
    names=set();globals_=set()
    for href in p.links:
        if ARCHIVE_RE.fullmatch(href):
            archive_stamp(href);names.add(href)
        elif GLOBAL_RE.fullmatch(href):
            # Listed as a baseline hint, deliberately never downloaded by this job.
            archive_stamp(href.replace('Freemium_legi_global_','LEGI_'));globals_.add(href)
        elif href.startswith('LEGI_') and href.endswith('.tar.gz'):
            raise ValueError('Nom de delta malformé dans le catalogue')
    require(names,'Aucun delta reconnu ; ne pas assimiler à un catalogue vide fiable')
    return {'sourceUrl':BASE,'deltas':[{'name':name,'timestampLabel':archive_stamp(name),'day':archive_stamp(name)[:10]} for name in sorted(names)],
            'globalArchivesListed':sorted(globals_),'coverage':'VISIBLE_DIRECTORY_ONLY'}

def fetch_index():
    req=urllib.request.Request(BASE,headers={'Accept':'text/html','User-Agent':'Regula/0.5 (DILA open data; bounded catalog sync)'})
    opener=urllib.request.build_opener(NoRedirect())
    with opener.open(req,timeout=30) as r:
        require(r.status==200 and r.geturl()==BASE,'Réponse catalogue HTTP inattendue')
        require(r.headers.get_content_type()=='text/html','Type de catalogue inattendu')
        d=r.headers.get('Content-Length')
        if d is not None:require(d.isdigit() and int(d)<=MAX_INDEX,'Taille catalogue annoncée excessive')
        raw=r.read(MAX_INDEX+1)
        require(0<len(raw)<=MAX_INDEX and (d is None or len(raw)==int(d)),'Catalogue incomplet ou trop volumineux')
        return raw

def error_text(e):return ' '.join(str(e).split())[:250]

@contextmanager
def process_lock(dbpath):
    # POSIX advisory lock releases if the process is interrupted.
    lock=Path(str(dbpath)+'.sync.lock')
    fd=os.open(lock,os.O_CREAT|os.O_RDWR|getattr(os,'O_NOFOLLOW',0),0o600)
    try:
        try:fcntl.flock(fd,fcntl.LOCK_EX|fcntl.LOCK_NB)
        except BlockingIOError:raise ValueError('Une synchronisation est déjà en cours')
        yield
    finally:os.close(fd)

def validate_window(start,end,limit):
    date(start);date(end)
    days=(dt.date.fromisoformat(end)-dt.date.fromisoformat(start)).days
    require(0<=days<MAX_WINDOW_DAYS,'Fenêtre inversée ou supérieure à 366 jours')
    require(type(limit) is int and 1<=limit<=MAX_FILES,'Limite : 1 à 5 deltas par exécution')
    return days

class Sync:
    def __init__(self,corpus):self.c=corpus;self.db=corpus.db
    def _time(self,now=None):
        value=utc(now() if callable(now) else now)
        require(value is not None,'Horodatage requis');return value
    def discover(self,fetcher=fetch_index,now=None):
        try:
            raw=fetcher();manifest=parse_index(raw);status='OK';error=None
        except (ValueError,OSError) as e:
            raw=None;manifest=None;status='ERROR';error=error_text(e)
        observed=self._time(now)
        self.db.execute('BEGIN IMMEDIATE')
        try:
            last=self.db.execute('SELECT MAX(observed_at) FROM catalog_attempts').fetchone()[0]
            require(last is None or observed>=last,'Horloge du catalogue antérieure à la dernière observation')
            cur=self.db.execute('INSERT INTO catalog_attempts(observed_at,source_url,status,raw_digest,raw,manifest_json,error) VALUES(?,?,?,?,?,?,?)',
                                (observed,BASE,status,sha(raw) if raw else None,raw,canonical(manifest) if manifest else None,error))
            aid=cur.lastrowid;self.db.execute('COMMIT')
        except Exception:self.db.execute('ROLLBACK');raise
        return {'catalogAttemptId':aid,'observedAt':observed,'status':status,'digest':sha(raw) if raw else None,
                'visibleDeltas':len(manifest['deltas']) if manifest else 0,'latestDelta':manifest['deltas'][-1] if manifest else None,'error':error}
    def _checked_manifest(self,row):
        require(row['status']=='OK' and row['raw'] and sha(row['raw'])==row['raw_digest'] and row['source_url']==BASE,'Empreinte de catalogue incohérente')
        m=json.loads(row['manifest_json'])
        require(parse_index(row['raw'])==m,'Manifeste non concordant avec les octets collectés')
        return m
    def plan(self,start,end,limit=2,now=None,max_age_hours=24,max_lag_days=3):
        days=validate_window(start,end,limit)
        require(type(max_age_hours) is int and 1<=max_age_hours<=168 and type(max_lag_days) is int and 0<=max_lag_days<=30,'Politique de fraîcheur invalide')
        current=self._time(now);current_dt=dt.datetime.fromisoformat(current.replace('Z','+00:00'))
        self.db.execute('BEGIN')
        try:
            latest=self.db.execute('SELECT * FROM catalog_attempts ORDER BY id DESC LIMIT 1').fetchone()
            success=self.db.execute("SELECT * FROM catalog_attempts WHERE status='OK' ORDER BY id DESC LIMIT 1").fetchone()
            archives=self.db.execute('SELECT name,digest,errors_json,observed_at FROM archives ORDER BY name,digest').fetchall()
            by_name=collections.defaultdict(list)
            for a in archives:by_name[a['name']].append(a)
            if success:
                manifest=self._checked_manifest(success)
                age=(current_dt-dt.datetime.fromisoformat(success['observed_at'].replace('Z','+00:00'))).total_seconds()/3600
                latest_day=manifest['deltas'][-1]['day']
                lag=(current_dt.astimezone(PARIS).date()-dt.date.fromisoformat(latest_day)).days
            else:
                manifest={'deltas':[],'globalArchivesListed':[]};age=None;latest_day=None;lag=None
            healthy='NO_CATALOG' if latest is None else 'CATALOG_ERROR' if latest['status']=='ERROR' else 'CLOCK_INVALID' if age is not None and age<0 else 'STALE_CATALOG' if age is not None and age>max_age_hours else 'READY'
            freshness='UNKNOWN' if lag is None else 'FUTURE_LABEL' if lag<0 else 'LAG_WARNING' if lag>max_lag_days else 'WITHIN_POLICY'
            visible={e['name'] for e in manifest['deltas']}
            entries=[]
            for e in manifest['deltas']:
                if not start<=e['day']<=end:continue
                matches=by_name.get(e['name'],[])
                status='PENDING' if not matches else 'CONFLICT' if len(matches)>1 else 'PARTIAL' if json.loads(matches[0]['errors_json']) else 'IMPORTED'
                entries.append({**e,'status':status,'archiveDigests':[a['digest'] for a in matches]})
            previous=set()
            for row in self.db.execute("SELECT * FROM catalog_attempts WHERE status='OK' AND id!=? ORDER BY id", (success['id'] if success else -1,)):
                for entry in self._checked_manifest(row)['deltas']:
                    if start<=entry['day']<=end:previous.add(entry['name'])
            retired=sorted(previous-visible)
            historical_pending=[n for n in retired if not by_name.get(n)]
            retired_unresolved=[n for n in retired if len(by_name.get(n,[]))>1 or (by_name.get(n) and any(json.loads(a['errors_json']) for a in by_name[n]))]
            extra=sorted(n for n in by_name if n not in visible and start<=archive_stamp(n)[:10]<=end)
            visible_days={e['day'] for e in entries}
            unlisted_days=[(dt.date.fromisoformat(start)+dt.timedelta(days=i)).isoformat() for i in range(days+1) if (dt.date.fromisoformat(start)+dt.timedelta(days=i)).isoformat() not in visible_days]
            counts={k:sum(e['status']==k for e in entries) for k in ('PENDING','IMPORTED','PARTIAL','CONFLICT')}
            pending=[e['name'] for e in entries if e['status']=='PENDING']
            selected=pending[:limit] if healthy=='READY' else []
            coverage='UNKNOWN_CATALOG' if not success else 'HISTORICAL_GAP' if historical_pending or retired_unresolved else 'NO_VISIBLE_DELTA' if not entries else 'REVIEW_REQUIRED' if counts['PARTIAL'] or counts['CONFLICT'] else 'PENDING' if pending else 'VISIBLE_WINDOW_COMPLETE'
            result={'notice':NOTICE+' Couverture limitée aux entrées effectivement listées ; les jours non listés ne prouvent pas une lacune de publication.',
                    'window':{'from':start,'to':end},'catalogAttemptId':latest['id'] if latest else None,'lastCatalogSuccessId':success['id'] if success else None,
                    'lastCatalogSuccessAt':success['observed_at'] if success else None,'catalogStatus':healthy,'catalogAgeHours':round(age,3) if age is not None else None,
                    'latestCatalogDay':latest_day,'sourceLagDays':lag,'sourceFreshness':freshness,'policy':{'maxCatalogAgeHours':max_age_hours,'maxLabelLagDays':max_lag_days},
                    'visibleDeltasTotal':len(manifest['deltas']),'globalArchivesListed':manifest['globalArchivesListed'],'coverage':coverage,
                    'counts':counts,'entries':entries,'selected':selected,'limit':limit,'maxAttemptedDownloadBytes':limit*MAX_COMPRESSED,
                    'daysWithoutListedArchive':unlisted_days,'retiredFromIndex':retired,'historicalUnresolved':sorted(set(historical_pending+retired_unresolved)),
                    'importedNotInCurrentIndex':extra,'activatesRule':False}
            self.db.execute('COMMIT');return result
        except Exception:self.db.execute('ROLLBACK');raise
    def _store_run(self,run_id,status,result,finished=None):
        self.db.execute('UPDATE sync_runs SET status=?,result_json=?,finished_at=? WHERE run_id=?',(status,canonical(result),finished,run_id))
    def run(self,start,end,limit=2,fetcher=fetch_index,downloader=download,now=None,directory=None):
        validate_window(start,end,limit)
        with process_lock(self.c.path):
            resumed_at=self._time(now)
            # If we have the process lock, an old RUNNING entry is no longer active.
            for row in self.db.execute("SELECT * FROM sync_runs WHERE status='RUNNING'").fetchall():
                prior=json.loads(row['result_json']);prior.update({'status':'INTERRUPTED','interruption':'Exécution précédente interrompue ; réconciliation par le corpus requise.','finishedAt':resumed_at})
                self._store_run(row['run_id'],'INTERRUPTED',prior,resumed_at)
            discovery=self.discover(fetcher,now)
            plan=self.plan(start,end,limit,now=now)
            run_id=str(uuid4());started=self._time(now)
            result={'eventType':EVENT,'schemaVersion':1,'runId':run_id,'startedAt':started,'status':'RUNNING','catalogAttemptId':discovery['catalogAttemptId'],
                    'discovery':discovery,'initialPlan':plan,'attempts':[],'activatesRule':False,'requiresLegalReview':True}
            self.db.execute('INSERT INTO sync_runs VALUES(?,?,?,?,?,?,?)',
                            (run_id,discovery['catalogAttemptId'],started,None,'RUNNING',canonical({'from':start,'to':end,'limit':limit}),canonical(result)))
            working=Path(directory) if directory else self.c.path.parent/'sync-downloads'
            if plan['selected']:
                working.mkdir(parents=True,exist_ok=True)
            for name in plan['selected']:
                # Each run gets an isolated temporary directory. Corpus retains raw archives transactionally.
                try:
                    with tempfile.TemporaryDirectory(prefix='legi-run-',dir=working) as td:
                        path,receipt=downloader(name,td)
                        require(Path(path).name==name,'Nom téléchargé inattendu')
                        event=self.c.ingest(path,receipt)
                    result['attempts'].append({'name':name,'status':event['status'],'import':event})
                except (ValueError,OSError,tarfile.TarError,sqlite3.Error) as e:
                    result['attempts'].append({'name':name,'status':'ERROR','error':error_text(e)})
                self._store_run(run_id,'RUNNING',result)
            final=self.plan(start,end,limit,now=now)
            summary=self.c.stats()
            if plan['catalogStatus']!='READY':status='BLOCKED'
            elif any(x['status'] in ('ERROR','IMPORTED_PARTIAL') for x in result['attempts']) or final['coverage'] in ('REVIEW_REQUIRED','HISTORICAL_GAP') or summary['conflictingIds'] or summary['conflictingArchiveNames'] or summary['parseErrors']:status='PARTIAL'
            elif final['coverage']=='PENDING':status='PROGRESS'
            elif final['coverage']=='VISIBLE_WINDOW_COMPLETE':status='COMPLETED_WINDOW' if result['attempts'] else 'NO_WORK'
            else:status='NO_VISIBLE_DELTA'
            finished=self._time(now);result.update({'status':status,'finishedAt':finished,'finalPlan':final,'corpusSummary':summary})
            self._store_run(run_id,status,result,finished)
            return result
    def recent_runs(self,limit=10):
        require(type(limit) is int and 1<=limit<=100,'Limite de journal invalide')
        return [{'runId':r['run_id'],'startedAt':r['started_at'],'finishedAt':r['finished_at'],'status':r['status'],'catalogAttemptId':r['catalog_id']} for r in self.db.execute('SELECT * FROM sync_runs ORDER BY started_at DESC,run_id LIMIT ?',(limit,))]
    def verify(self,deep=False):
        corpus=self.c.verify(deep)
        attempts=0
        for row in self.db.execute('SELECT * FROM catalog_attempts ORDER BY id'):
            attempts+=1
            require(row['source_url']==BASE and utc(row['observed_at'])==row['observed_at'],'Métadonnées catalogue incohérentes')
            if row['status']=='OK':self._checked_manifest(row);require(row['error'] is None,'Erreur sur succès catalogue')
            else:require(row['status']=='ERROR' and row['error'] and row['raw'] is None and row['raw_digest'] is None and row['manifest_json'] is None,'Essai catalogue erroné')
        runs=0
        for row in self.db.execute('SELECT * FROM sync_runs'):
            runs+=1;r=json.loads(row['result_json']);req=json.loads(row['request_json'])
            validate_window(req['from'],req['to'],req['limit'])
            require(r['runId']==row['run_id'] and r['catalogAttemptId']==row['catalog_id'] and r['startedAt']==row['started_at'] and r['status']==row['status'] and r.get('activatesRule') is False,'Journal de synchronisation incohérent')
            require(row['finished_at']==r.get('finishedAt') and (row['status']=='RUNNING')==(row['finished_at'] is None),'Fin d’exécution incohérente')
        return {'status':'INTEGRITY_OK','catalogAttempts':attempts,'syncRuns':runs,'corpus':corpus}

def main():
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--db',type=Path,default=Path('.regula/corpus.sqlite3'))
    sub=parser.add_subparsers(dest='command',required=True)
    sub.add_parser('discover')
    for cmd in ('plan','run'):
        p=sub.add_parser(cmd);p.add_argument('--from',dest='start',required=True);p.add_argument('--to',dest='end',required=True);p.add_argument('--limit',type=int,default=2)
    sub.add_parser('status')
    v=sub.add_parser('verify');v.add_argument('--deep',action='store_true')
    args=parser.parse_args();code=0
    with Corpus(args.db) as c:
        s=Sync(c)
        if args.command=='discover':
            with process_lock(c.path):r=s.discover()
            code=0 if r['status']=='OK' else 2
        elif args.command=='plan':
            r=s.plan(args.start,args.end,args.limit);code=0 if r['catalogStatus']=='READY' else 2
        elif args.command=='run':
            r=s.run(args.start,args.end,args.limit);code=0 if r['status'] in ('COMPLETED_WINDOW','NO_WORK','PROGRESS') else 2
        elif args.command=='status':
            today=dt.datetime.now(PARIS).date();start=(today-dt.timedelta(days=6)).isoformat()
            plan=s.plan(start,today.isoformat());r={'plan':plan,'recentRuns':s.recent_runs(),'corpus':c.stats()}
            code=0 if plan['catalogStatus']=='READY' else 2
        else:
            with process_lock(c.path):r=s.verify(args.deep)
    print(json.dumps(r,ensure_ascii=False,indent=2));return code
if __name__=='__main__':
    try:sys.exit(main())
    except (ValueError,OSError,sqlite3.Error,tarfile.TarError,KeyError,TypeError) as e:
        print('Regula Sync : '+str(e),file=sys.stderr);sys.exit(1)
