import hashlib,json,os,secrets,sqlite3,subprocess,tempfile,threading,unittest
from pathlib import Path
from .store import Store,Invalid,Conflict,init_db,migrate_db
from .sync import git_blob,sync_batch,sync_history
from .api import create_server
from .audit_history import audit_history
from .test_portfolio import catalog,SHA

class SyncTests(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup);self.base=Path(self.tmp.name)
  self.db=self.base/'test.sqlite3';init_db(self.db);self.store=Store(self.db)
 def manifest(self,revs,expected=0,workspace='a'):
  entries=[]
  for x in revs:
   p=self.base/('rev-'+str(x['revision'])+'.json');data=json.dumps(x).encode();p.write_bytes(data)
   entries.append({'revision':x['revision'],'commit':SHA,'blobSha':git_blob(data),'file':p.name})
  p=self.base/'manifest.json';p.write_text(json.dumps({'workspaceId':workspace,'expectedCurrent':expected,'entries':entries}))
  return p
 def test_import_batch_replay(self):
  p=self.manifest([catalog(1),catalog(2)])
  self.assertEqual(sync_batch(self.store,p)['importedCount'],2)
  self.assertEqual(sync_batch(self.store,p)['status'],'UNCHANGED')
  self.assertEqual(self.store.verify()['syncRuns'],2)
  self.assertEqual(self.store.get('a')['revision'],2)
 def test_incremental(self):
  sync_batch(self.store,self.manifest([catalog(1)]))
  self.assertEqual(sync_batch(self.store,self.manifest([catalog(2)],1))['afterRevision'],2)
 def test_conflict_rollback(self):
  sync_batch(self.store,self.manifest([catalog(1)]))
  p=self.manifest([catalog(2),catalog(3,date='2020-01-01')],1)
  with self.assertRaises(Conflict):sync_batch(self.store,p)
  self.assertEqual(self.store.get('a')['revision'],1)
  self.assertEqual(sync_history(self.store,'a')[-1]['status'],'BLOCKED')
 def test_divergence(self):
  sync_batch(self.store,self.manifest([catalog(1)]))
  with self.assertRaises(Conflict):sync_batch(self.store,self.manifest([catalog(1,name='different')]))
 def test_stale(self):
  sync_batch(self.store,self.manifest([catalog(1),catalog(2)]))
  with self.assertRaises(Conflict):sync_batch(self.store,self.manifest([catalog(1)]))
 def test_expected_current(self):
  sync_batch(self.store,self.manifest([catalog(1)]))
  with self.assertRaises(Conflict):sync_batch(self.store,self.manifest([catalog(2)]))
 def test_gap(self):
  with self.assertRaises(Conflict):sync_batch(self.store,self.manifest([catalog(1),catalog(3)]))
  self.assertIsNone(self.store.get('a'))
 def test_blob_tamper(self):
  p=self.manifest([catalog(1)])
  (self.base/'rev-1.json').write_text('{}')
  with self.assertRaises(Invalid):sync_batch(self.store,p)
  self.assertEqual(sync_history(self.store,'a')[-1]['error_code'],'INVALID_SOURCE')
 def test_path_escape(self):
  p=self.manifest([catalog(1)]);m=json.loads(p.read_text());m['entries'][0]['file']='../outside.json';p.write_text(json.dumps(m))
  with self.assertRaises(Invalid):sync_batch(self.store,p)
 def test_isolation(self):
  sync_batch(self.store,self.manifest([catalog(1)],workspace='a'))
  sync_batch(self.store,self.manifest([catalog(1,name='other')],workspace='b'))
  self.assertNotEqual(self.store.get('a')['digest'],self.store.get('b')['digest'])
  self.assertEqual(len(sync_history(self.store,'a')),1)
 def test_migration(self):
  self.store.import_registry('a',catalog(1),SHA,0)
  c=sqlite3.connect(self.db);c.executescript('DROP TABLE sync_runs; PRAGMA user_version=1;');c.close()
  self.assertEqual(migrate_db(self.db)['status'],'MIGRATED')
  self.assertEqual(migrate_db(self.db)['status'],'UNCHANGED')
  self.assertEqual(self.store.get('a')['revision'],1)
 def test_unknown_schema(self):
  c=sqlite3.connect(self.db);c.execute('PRAGMA user_version=99');c.close()
  with self.assertRaises(Invalid):migrate_db(self.db)
 def test_three_real_clients(self):
  sync_batch(self.store,self.manifest([catalog(1)]))
  tokens={c:secrets.token_urlsafe(32) for c in ('ba','maestro','atlas')}
  rights=[{'client':c,'workspaceId':'a','tokenSha256':hashlib.sha256(t.encode()).hexdigest()} for c,t in tokens.items()]
  server=create_server(self.store,rights,0);thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
  try:
   env={**os.environ,'PORTFOLIO_ORIGIN':f'http://127.0.0.1:{server.server_port}','PORTFOLIO_WORKSPACE':'a',**{'PORTFOLIO_TOKEN_'+c.upper():t for c,t in tokens.items()}}
   r=subprocess.run(['node','scripts/portfolio-recipe.mjs'],env=env,capture_output=True,text=True,timeout=15,check=True)
   self.assertEqual([x['client'] for x in json.loads(r.stdout)],['ba','maestro','atlas'])
   env['PORTFOLIO_TOKEN_ATLAS']=secrets.token_urlsafe(32)
   r=subprocess.run(['node','scripts/portfolio-recipe.mjs'],env=env,capture_output=True,text=True,timeout=15)
   self.assertNotEqual(r.returncode,0);self.assertIn('401',r.stderr)
  finally:server.shutdown();server.server_close();thread.join()

 def test_blocker_evidence_survives_incremental_sync_and_reopen(self):
  a=catalog(1);item=a['projects'][0]['items'][0];item.update(ref='ANO-MAE-BLOCK-001',status='Correction prototype',evidence='https://github.com/nicolasschirmer-lab/BaBanking/actions/runs/53032424781',auditAcceptance='Qualification indépendante restante')
  sync_batch(self.store,self.manifest([a]))
  b=json.loads(json.dumps(a));b['revision']=2;b['projects'][0]['items'][0]['status']='Ticket ouvert'
  manifest=self.manifest([b],1);sync_batch(self.store,manifest)
  reopened=Store(self.db);self.assertEqual(reopened.get('a')['registry'],b);self.assertEqual(reopened.get('a',1)['registry'],a)
  self.assertEqual(sync_batch(reopened,manifest)['status'],'UNCHANGED');self.assertEqual(reopened.verify()['revisions'],2)


class HistoryAuditTests(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup);self.base=Path(self.tmp.name)
 def manifest(self,records,expected=2):
  entries=[]
  for n,x in enumerate(records):
   p=self.base/('snap-'+str(n)+'.json');data=json.dumps(x).encode();p.write_bytes(data)
   entries.append({'revision':x['revision'],'commit':format(n+1,'040x'),'blobSha':git_blob(data),'file':p.name})
  path=self.base/'history.json';path.write_text(json.dumps({'schemaVersion':1,'expectedLatestRevision':expected,'entries':entries}))
  return path
 def test_audit_complete_read_only(self):
  p=self.manifest([catalog(1),catalog(2)])
  originals={x.name:x.read_bytes() for x in self.base.iterdir()}
  result=audit_history(p);self.assertEqual(result['status'],'READY_FOR_SYNC_REVIEW')
  self.assertEqual(result['validContinuousPrefix'],2)
  self.assertEqual(result['authorization'],'NOT_GRANTED')
  self.assertEqual(originals,{x.name:x.read_bytes() for x in self.base.iterdir()})
 def test_audit_missing_revision(self):
  r=audit_history(self.manifest([catalog(1),catalog(3)],3))
  self.assertEqual(r['missingRevisions'],[2]);self.assertEqual(r['firstBlockingRevision'],2);self.assertEqual(r['distinctRevisionCount'],2)
 def test_audit_same_revision_different_blob_never_selects(self):
  p=self.manifest([catalog(1),catalog(2),catalog(2,name='Variante')])
  r=audit_history(p);self.assertEqual(r['status'],'BLOCKED')
  self.assertEqual(r['validContinuousPrefix'],1);self.assertEqual(r['divergentRevisions'][0]['variants'],2)
  self.assertEqual(len(r['entries']),3)
 def test_audit_identical_duplicate_preserves_provenance(self):
  r=audit_history(self.manifest([catalog(1),catalog(2),catalog(2)]))
  self.assertEqual(r['identicalDuplicateRevisions'],[2]);self.assertEqual(r['validContinuousPrefix'],2)
  self.assertEqual(len(r['entries']),3)
 def test_audit_invalid_schema_and_later_valid_no_skip(self):
  bad=catalog(2);bad['projects'][0]['source']=None
  r=audit_history(self.manifest([catalog(1),bad,catalog(3)],3))
  self.assertEqual(r['invalidRevisions'],[2]);self.assertEqual(r['validContinuousPrefix'],1)
  self.assertEqual(r['schemaValidCount'],2)
 def test_audit_blob_tamper(self):
  p=self.manifest([catalog(1),catalog(2)])
  (self.base/'snap-1.json').write_text('{}')
  r=audit_history(p);self.assertEqual(r['hashVerifiedCount'],1)
  self.assertEqual(r['entries'][1]['error'],'BLOB_MISMATCH')
  self.assertEqual(r['firstBlockingRevision'],2)
 def test_audit_date_regression(self):
  r=audit_history(self.manifest([catalog(1),catalog(2,date='2020-01-01')]))
  self.assertEqual(r['dateRegressions'],[2]);self.assertEqual(r['validContinuousPrefix'],1)
 def test_audit_path_escape_and_duplicate_commit_rejected(self):
  p=self.manifest([catalog(1),catalog(2)]);m=json.loads(p.read_text())
  m['entries'][0]['file']='../outside.json';p.write_text(json.dumps(m))
  with self.assertRaises(Invalid):audit_history(p)
  p=self.manifest([catalog(1),catalog(2)]);m=json.loads(p.read_text())
  m['entries'][1]['commit']=m['entries'][0]['commit'];p.write_text(json.dumps(m))
  with self.assertRaises(Invalid):audit_history(p)

class BaselineTests(unittest.TestCase):
 def setUp(self):
  from .baseline import BaselineStore
  self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup);self.base=Path(self.tmp.name)
  self.db=self.base/'baseline.sqlite3';self.workspace='baseline-test'
  bad=catalog(2);bad['projects'][0]['source']=None
  self.history_manifest=self.base/'history.json'
  entries=[]
  for n,x in enumerate([catalog(1),bad],1):
   p=self.base/('history-'+str(n)+'.json');data=json.dumps(x).encode();p.write_bytes(data)
   entries.append({'revision':n,'commit':format(n,'040x'),'blobSha':git_blob(data),'file':p.name})
  self.history_manifest.write_text(json.dumps({'schemaVersion':1,'expectedLatestRevision':2,'entries':entries}))
  self.report=self.base/'report.json';self.report.write_text(json.dumps(audit_history(self.history_manifest)))
  self.anchor_file,self.anchor_commit,self.anchor_blob=self.source(catalog(3))
  self.store=BaselineStore(self.db)
 def source(self,x,commit=None):
  p=self.base/('source-'+str(x['revision'])+'.json');raw=json.dumps(x).encode();p.write_bytes(raw)
  return p,commit or format(x['revision'],'040x'),git_blob(raw)
 def create(self,**changes):
  from .baseline import initialize_baseline
  args={'workspace':self.workspace,'history_manifest':self.history_manifest,'history_report':self.report,'anchor_file':self.anchor_file,'source_commit':self.anchor_commit,'blob_sha':self.anchor_blob,'decision_ref':'https://github.com/nicolasschirmer-lab/BaBanking/issues/33','accept_discontinuity':True}
  args.update(changes);return initialize_baseline(self.db,**args)
 def append(self,x,expected=3,commit=None):
  p,h,b=self.source(x,commit);return self.store.append(source_file=p,source_commit=h,blob_sha=b,expected_current=expected)
 def test_baseline_requires_explicit_acceptance_and_does_not_overwrite(self):
  with self.assertRaises(Invalid):self.create(accept_discontinuity=False)
  self.assertFalse(self.db.exists())
  self.create();before=self.db.read_bytes()
  with self.assertRaises(FileExistsError):self.create()
  self.assertEqual(self.db.read_bytes(),before)
 def test_security_sql_baseline_rejects_context_and_keeps_literal_values(self):
  bad="baseline' OR '1'='1"
  with self.assertRaises(Invalid):self.create(workspace=bad)
  self.assertFalse(self.db.exists())
  payload="Projet ' ; DROP TABLE baseline_revisions; --"
  anchor,commit,blob=self.source(catalog(3,name=payload))
  self.create(anchor_file=anchor,source_commit=commit,blob_sha=blob)
  self.assertEqual(self.store.get(self.workspace)['registry']['projects'][0]['name'],payload)
  self.assertEqual(self.append(catalog(4,name=payload))['status'],'IMPORTED')
  self.assertEqual(self.store.get(self.workspace,4)['registry']['projects'][0]['name'],payload)
  for operation in (lambda:self.store.get(bad),lambda:self.store.history(bad),
                    lambda:self.store.get(self.workspace,"4 OR 1=1"),
                    lambda:self.append(catalog(5),commit=bad)):
   with self.subTest(operation=operation):
    with self.assertRaises((Invalid,Conflict)):operation()
  # A rejected append may write a diagnostic journal, but must never add a revision.
  self.assertEqual([x['revision'] for x in self.store.history(self.workspace)],[3,4])
  self.assertEqual(self.store.verify()['currentRevision'],4)
 def test_baseline_archive_and_anchor_not_renumbered(self):
  result=self.create();self.assertEqual(result['anchorRevision'],3);self.assertEqual(result['archivedSnapshots'],2)
  self.assertEqual(result['baseline']['verifiedHistoricalPrefix'],1)
  self.assertEqual([x['revision'] for x in self.store.history(self.workspace)],[3])
  self.assertIsNone(self.store.get(self.workspace,1))
  self.assertEqual(self.store.get(self.workspace)['baseline']['mode'],'BASELINE_DISCONTINUOUS')
  self.assertIsNone(self.store.get('other'))
  self.assertEqual(self.store.history('other'),[])
  with self.assertRaises(Invalid):Store(self.db).get(self.workspace)
 def test_baseline_report_mismatch_and_anchor_gap_rejected(self):
  original=self.report.read_bytes();self.report.write_text('{}')
  with self.assertRaises(Invalid):self.create()
  self.report.write_bytes(original);p,h,b=self.source(catalog(4))
  with self.assertRaises(Invalid):self.create(anchor_file=p,source_commit=h,blob_sha=b)
  self.assertFalse(self.db.exists())
 def test_baseline_archive_tamper_detected(self):
  self.create()
  con=sqlite3.connect(self.db);con.execute("UPDATE archived_snapshots SET raw=? WHERE revision=2",(b'{}',));con.commit();con.close()
  with self.assertRaises(Invalid):self.store.verify()
 def test_baseline_append_and_idempotent_exact_replay(self):
  self.create();self.assertEqual(self.append(catalog(4))['status'],'IMPORTED')
  self.assertEqual(self.append(catalog(4),expected=4)['status'],'UNCHANGED')
  self.assertEqual(self.store.verify()['currentRevision'],4)
  self.assertEqual([x['revision'] for x in self.store.history(self.workspace)],[3,4])
 def test_baseline_gap_conflict_and_date_regression_blocked(self):
  self.create()
  for x in [catalog(5),catalog(2),catalog(4,date='2020-01-01'),catalog(3,name='différente')]:
   with self.assertRaises(Conflict):self.append(x)
  self.assertEqual(self.store.verify()['currentRevision'],3)
  con=sqlite3.connect(self.db)
  self.assertEqual(con.execute("SELECT count(*) FROM append_journal WHERE status='BLOCKED'").fetchone()[0],4)
  con.close()
 def test_baseline_expected_current_and_blob_mismatch(self):
  self.create()
  with self.assertRaises(Conflict):self.append(catalog(4),expected=2)
  p,h,b=self.source(catalog(4))
  with self.assertRaises(Invalid):self.store.append(source_file=p,source_commit=h,blob_sha='0'*40,expected_current=3)
  self.assertEqual(self.store.verify()['currentRevision'],3)
 def test_baseline_removed_row_refuses_read_and_append(self):
  self.create();self.append(catalog(4));self.append(catalog(5),expected=4)
  con=sqlite3.connect(self.db);con.execute('DELETE FROM baseline_revisions WHERE revision=4');con.commit();con.close()
  with self.assertRaises(Invalid):self.store.get(self.workspace)
  with self.assertRaises(Invalid):self.append(catalog(6),expected=5)
 def test_baseline_http_explicit_metadata_and_no_history_before_anchor(self):
  import urllib.request,urllib.error
  self.create();token=secrets.token_urlsafe(32);other=secrets.token_urlsafe(32)
  rights=[{'client':'atlas','workspaceId':w,'tokenSha256':hashlib.sha256(t.encode()).hexdigest()} for w,t in [(self.workspace,token),('other',other)]]
  server=create_server(self.store,rights,0);thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
  try:
   origin=f'http://127.0.0.1:{server.server_port}'
   def read(path,credential=token,etag=None):
    headers={'Authorization':'Bearer '+credential}
    if etag:headers['If-None-Match']=etag
    try:
     with urllib.request.urlopen(urllib.request.Request(origin+path,headers=headers)) as r:return r.status,json.loads(r.read()),r.headers.get('ETag')
    except urllib.error.HTTPError as e:return e.code,None,e.headers.get('ETag')
   status,body,tag=read('/v1/portfolio');self.assertEqual(status,200)
   self.assertEqual(body['baseline']['anchorRevision'],3)
   self.assertEqual(read('/v1/portfolio',etag=tag)[0],304)
   self.assertEqual(read('/v1/revisions/2')[0],404)
   self.assertEqual(read('/v1/portfolio',other)[0],404)
   self.assertEqual(read('/v1/revisions',other)[0],404)
   history=read('/v1/revisions')[1];self.assertEqual(history['baseline']['archivedSnapshotCount'],2)
   self.assertEqual([x['revision'] for x in history['revisions']],[3])
  finally:server.shutdown();server.server_close();thread.join()
 def test_baseline_cli_serves_canonical_class(self):
  import urllib.request
  self.create();token=secrets.token_urlsafe(32)
  rights=self.base/'credentials.json'
  fd=os.open(rights,os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600)
  with os.fdopen(fd,'w') as f:json.dump([{'client':'atlas','workspaceId':self.workspace,'tokenSha256':hashlib.sha256(token.encode()).hexdigest()}],f)
  proc=subprocess.Popen(['python3','-m','portfolio_server.baseline','--db',str(self.db),'serve','--credentials',str(rights),'--port','0'],stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
  try:
   import select,re
   ready=select.select([proc.stdout],[],[],10)[0]
   self.assertTrue(ready)
   line=proc.stdout.readline();match=re.search(r'http://127\.0\.0\.1:[0-9]+',line);self.assertIsNotNone(match,line)
   with urllib.request.urlopen(urllib.request.Request(match.group(0)+'/v1/portfolio',headers={'Authorization':'Bearer '+token}),timeout=3) as r:
    self.assertEqual(json.loads(r.read())['baseline']['anchorRevision'],3)
  finally:
   proc.terminate();proc.communicate(timeout=10)
