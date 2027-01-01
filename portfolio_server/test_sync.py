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
