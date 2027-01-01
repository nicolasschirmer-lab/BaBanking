import copy,hashlib,json,secrets,sqlite3,tempfile,threading,unittest,urllib.request,urllib.error
from pathlib import Path
from .store import Store,Invalid,Conflict,validate_registry,read_registry,init_db
from .api import create_server,validate_credentials,load_credentials
SHA='a'*40
URL='https://github.com/nicolasschirmer-lab/BaBanking/issues/1'
def catalog(revision=1,date='2026-12-31',name='Projet'):
 return {'schemaVersion':1,'revision':revision,'observedOn':date,'projects':[{'id':'project','name':name,'coverage':'documented','source':URL,'items':[{'ref':'X-001','priority':'P0','title':'Titre','status':'À faire','source':URL,'criteria':'Attendu'}]}]}
class RegistrySourceTests(unittest.TestCase):
 def test_atlas_nexus_sources_and_proofs(self):
  x=catalog();item=x['projects'][0]['items'][0]
  for repo in ('atlas','nexus','regula','mercure','factelia'):
   base='https://github.com/nicolasschirmer-lab/'+repo
   item['source']=base+'/blob/'+SHA+'/README.md'
   item['evidence']=base+'/actions/runs/123'
   validate_registry(x)
   item['source']=base+'/commit/'+SHA
   validate_registry(x)
   item['source']=base+'/blob/main/README.md'
   with self.assertRaises(Invalid):validate_registry(x)
  item['source']='https://github.com/nicolasschirmer-lab/unknown/blob/'+SHA+'/README.md'
  with self.assertRaises(Invalid):validate_registry(x)
  item['source']='https://github.com/nicolasschirmer-lab/atlas/blob/'+SHA+'/README.md'
  item['evidence']='https://github.com/nicolasschirmer-lab/unknown/actions/runs/123'
  with self.assertRaises(Invalid):validate_registry(x)
 def test_published_registry_contract(self):
  x=read_registry(Path(__file__).resolve().parents[1]/'data/portfolio-registry.js')
  self.assertGreaterEqual(x['revision'],57)
  self.assertTrue(any(p['id']=='atlas' for p in x['projects']))
  self.assertTrue(any(p['id']=='nexus' for p in x['projects']))

class StorageTests(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();self.path=Path(self.tmp.name)/'db.sqlite3';init_db(self.path);self.store=Store(self.path)
 def tearDown(self):self.tmp.cleanup()
 def insert(self,r=1,workspace='a',expected=0,**kw):return self.store.import_registry(workspace,catalog(r,**kw),SHA,expected)
 def test_init_refuses_overwrite(self):
  self.insert()
  with self.assertRaises(FileExistsError):init_db(self.path)
  self.assertEqual(self.store.get('a')['revision'],1)
 def test_new_revisions_and_history(self):
  self.insert();self.insert(2,expected=1,name='Révision deux')
  self.assertEqual(self.store.get('a')['registry']['projects'][0]['name'],'Révision deux')
  self.assertEqual(self.store.get('a',1)['registry']['projects'][0]['name'],'Projet')
  self.assertEqual([x['revision'] for x in self.store.history('a')],[1,2])
  self.assertEqual(self.store.verify()['revisions'],2)
 def test_duplicate_idempotent_even_old_revision(self):
  self.insert();self.insert(2,expected=1);self.assertEqual(self.insert()['status'],'DUPLICATE');self.assertEqual(self.store.get('a')['revision'],2)
 def test_same_revision_different_content_conflict(self):
  self.insert()
  with self.assertRaises(Conflict):self.insert(name='Modifié')
  self.assertEqual(len(self.store.history('a')),1)
 def test_expected_revision_gap_and_regressive_date(self):
  self.insert()
  for r,e,d in [(2,0,'2026-12-31'),(3,1,'2026-12-31'),(2,1,'2026-12-30')]:
   with self.assertRaises(Conflict):self.insert(r,expected=e,date=d)
  self.assertEqual(self.store.get('a')['revision'],1)
 def test_no_bootstrap_with_missing_history(self):
  with self.assertRaises(Conflict):self.insert(4)
  self.assertIsNone(self.store.get('a'))
 def test_workspace_isolation(self):
  self.insert();self.insert(workspace='b',name='Autre')
  self.assertEqual(self.store.get('a')['registry']['projects'][0]['name'],'Projet')
  self.assertEqual(self.store.get('b')['registry']['projects'][0]['name'],'Autre')
  self.assertEqual(self.store.history('c'),[])
 def test_invalid_source_and_schema(self):
  for change in [lambda x:x.update(schemaVersion=True),lambda x:x['projects'][0]['items'][0].update(source='javascript:alert(1)'),lambda x:x.update(revision=True),lambda x:x.update(observedOn='2026-02-31'),lambda x:x['projects'][0]['items'][0].update(private='secret')]:
   x=catalog();change(x)
   with self.assertRaises(Invalid):validate_registry(x)
 def test_governance_metadata_roundtrip_and_rejection(self):
  x=catalog();item=x['projects'][0]['items'][0]
  item.update(roadmapSprint=2,roadmapLabel='S1-S2',owner='Architecte',auditAcceptance='Recette validée',evidence='https://github.com/nicolasschirmer-lab/BaBanking/actions/runs/123',technicalRecommendation={'title':'Design System','priority':'P1','roadmapSprint':3,'criteria':'Tests visuels','source':URL})
  self.store.import_registry('a',x,SHA,0)
  self.assertEqual(self.store.get('a')['registry'],x)
  for patch in [{'roadmapSprint':True},{'roadmapLabel':'S-1'},{'roadmapLabel':0},{'owner':''},{'auditAcceptance':[]},{'evidence':'https://evil.example/123'},{'technicalRecommendation':{'title':'incomplet'}},{'technicalRecommendation':dict(item['technicalRecommendation'],source='javascript:alert(1)')}]:
   bad=copy.deepcopy(x);bad['projects'][0]['items'][0].update(patch)
   with self.assertRaises(Invalid):validate_registry(bad)
  self.assertEqual(self.store.get('a')['registry'],x)
 def test_duplicate_refs_and_projects(self):
  for change in [lambda x:x['projects'].append(x['projects'][0]),lambda x:x['projects'][0]['items'].append(x['projects'][0]['items'][0])]:
   x=catalog();change(x)
   with self.assertRaises(Invalid):validate_registry(x)
 def test_missing_source_marker_requires_previous_status(self):
  x=catalog();x['projects'][0]['items'][0]['sourceMissing']=True
  with self.assertRaises(Invalid):validate_registry(x)
  x['projects'][0]['items'][0]['lastSourceStatus']='À faire';validate_registry(x)
 def test_parse_literal_only_and_duplicate_json_keys(self):
  p=Path(self.tmp.name)/'source.js'
  p.write_text('// test\nexport const portfolioRegistry = '+json.dumps(catalog())+';');self.assertEqual(read_registry(p)['revision'],1)
  for raw in ['{"schemaVersion":1,"schemaVersion":2}','// x\nexport const portfolioRegistry = process.env;','{"x":NaN}']:
   p.write_text(raw)
   with self.assertRaises(Invalid):read_registry(p)
 def test_backup_reopens_and_original_unchanged(self):
  self.insert();p=Path(self.tmp.name)/'backup.sqlite3'
  self.assertEqual(self.store.backup(p)['status'],'INTEGRITY_OK');self.assertEqual(Store(p).get('a'),self.store.get('a'))
  with self.assertRaises(FileExistsError):self.store.backup(p)
 def test_corruption_detected(self):
  self.insert()
  con=sqlite3.connect(self.path);con.execute("UPDATE revisions SET digest=?",('0'*64,));con.commit();con.close()
  with self.assertRaises(Invalid):self.store.verify()
  with self.assertRaises(Invalid):self.store.get('a')
 def test_unknown_database_schema_refused_without_mutation(self):
  p=Path(self.tmp.name)/'unknown.sqlite3';sqlite3.connect(p).close()
  with self.assertRaises(Invalid):Store(p).verify()
 def test_bad_context_rejected(self):
  for w,c,e in [('bad id',SHA,0),('a','fake',0),('a',SHA,-1)]:
   with self.assertRaises(Invalid):self.store.import_registry(w,catalog(),c,e)
 def test_security_sql_payload_is_data_not_statement(self):
  self.insert(workspace='b',name='Autre')
  payload="Projet \' ; DROP TABLE revisions; --"
  self.insert(name=payload)
  self.assertEqual(self.store.get('a')['registry']['projects'][0]['name'],payload)
  self.assertEqual(self.store.get('b')['registry']['projects'][0]['name'],'Autre')
  self.assertEqual(self.store.verify()['revisions'],2)
 def test_security_sql_invalid_workspace_revision_and_source_refused(self):
  self.insert();before=self.path.read_bytes()
  bad="a' OR '1'='1"
  for operation in (lambda:self.store.get(bad),lambda:self.store.history(bad),
                    lambda:self.store.get('a',"1 OR 1=1"),
                    lambda:self.store.import_registry(bad,catalog(),SHA,0),
                    lambda:self.store.import_registry('a',catalog(2),bad,1)):
   with self.subTest(operation=operation):
    with self.assertRaises(Invalid):operation()
  self.assertEqual(self.path.read_bytes(),before)
  self.assertEqual(self.store.verify()['revisions'],1)
 def test_concurrent_expected_revision_only_one_wins(self):
  self.insert();out=[]
  barrier=threading.Barrier(2)
  def attempt(name):
   barrier.wait()
   try:out.append(self.insert(2,expected=1,name=name)['status'])
   except Conflict:out.append('CONFLICT')
  workers=[threading.Thread(target=attempt,args=(str(i),)) for i in range(2)]
  for t in workers:t.start()
  for t in workers:t.join()
  self.assertCountEqual(out,['IMPORTED','CONFLICT']);self.assertEqual(len(self.store.history('a')),2)
class APITests(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();p=Path(self.tmp.name)/'db.sqlite3';init_db(p);self.store=Store(p)
  self.store.import_registry('a',catalog(name='Alpha'),SHA,0);self.store.import_registry('b',catalog(name='Beta'),SHA,0)
  self.tokens={c:secrets.token_urlsafe(32) for c in ('ba','maestro','atlas')};self.rights=[{'tokenSha256':hashlib.sha256(v.encode()).hexdigest(),'workspaceId':'b' if k=='atlas' else 'a','client':k} for k,v in self.tokens.items()]
  self.server=create_server(self.store,self.rights,0);self.thread=threading.Thread(target=self.server.serve_forever,daemon=True);self.thread.start()
 def tearDown(self):self.server.shutdown();self.server.server_close();self.thread.join();self.tmp.cleanup()
 def get(self,path,client='ba',method='GET',headers=None):
  hdr=dict(headers or {})
  if client:hdr['Authorization']='Bearer '+self.tokens.get(client,client)
  req=urllib.request.Request('http://127.0.0.1:'+str(self.server.server_port)+path,headers=hdr,method=method)
  try:
   with urllib.request.urlopen(req,timeout=3) as r:return r.status,r.headers,json.loads(r.read())
  except urllib.error.HTTPError as e:return e.code,e.headers,json.loads(e.read()) if e.code!=304 else None
 def test_unauthenticated_and_wrong_token(self):
  for c in [None,'Z'*43]:self.assertEqual(self.get('/v1/portfolio',c)[0],401)
 def test_client_scopes_and_no_cross_tenant_query(self):
  self.assertEqual(self.get('/v1/portfolio','ba')[2]['registry']['projects'][0]['name'],'Alpha')
  self.assertEqual(self.get('/v1/portfolio','maestro')[2]['workspaceId'],'a')
  self.assertEqual(self.get('/v1/portfolio','atlas')[2]['registry']['projects'][0]['name'],'Beta')
  self.assertEqual(self.get('/v1/portfolio?workspace=b')[0],400)
 def test_security_encoded_sql_paths_do_not_disclose_other_workspace(self):
  for path in ('/v1/projects/project%27%20OR%201%3D1','/v1/revisions/1%20OR%201%3D1',
               '/v1/portfolio?workspace=b%27'):
   with self.subTest(path=path):
    status,headers,body=self.get(path)
    self.assertIn(status,(400,404))
    self.assertEqual(headers['X-Content-Type-Options'],'nosniff')
    self.assertNotIn('Beta',json.dumps(body))
  self.assertEqual(self.get('/v1/portfolio')[2]['registry']['projects'][0]['name'],'Alpha')
  self.assertEqual(self.store.verify()['revisions'],2)
 def test_projects_history_and_unknown(self):
  self.assertEqual(self.get('/v1/projects')[2]['projects'][0]['itemCount'],1)
  self.assertEqual(self.get('/v1/projects/project')[2]['project']['items'][0]['ref'],'X-001')
  self.assertEqual(self.get('/v1/revisions')[2]['revisions'][0]['revision'],1)
  self.assertEqual(self.get('/v1/revisions/1')[2]['revision'],1)
  self.assertEqual(self.get('/v1/revisions/2')[0],404)
  self.assertEqual(self.get('/v1/projects/unknown')[0],404)
 def test_representation_etag_and_no_store(self):
  status,h,_=self.get('/v1/portfolio');tag=h['ETag'];self.assertEqual(status,200)
  self.assertEqual(h['Cache-Control'],'private, no-store');self.assertEqual(self.get('/v1/portfolio',headers={'If-None-Match':tag})[0],304)
  self.assertEqual(self.get('/v1/projects',headers={'If-None-Match':tag})[0],200)
 def test_read_only(self):
  for method in ['POST','PUT','PATCH','DELETE','OPTIONS']:self.assertEqual(self.get('/v1/portfolio',method=method)[0],405)
 def test_unknown_route_and_encoded_path(self):
  for path in ['/v1/admin','/v1/projects/%2e%2e']:self.assertEqual(self.get(path)[0],404)
 def test_credentials_file_privacy_and_duplicate(self):
  p=Path(self.tmp.name)/'keys.json';p.write_text(json.dumps(self.rights));p.chmod(0o644)
  with self.assertRaises(Invalid):load_credentials(p)
  p.chmod(0o600);self.assertEqual(len(load_credentials(p)),3)
  with self.assertRaises(Invalid):validate_credentials([self.rights[0],self.rights[0]])

class CitadelRegistrySchemaTest(unittest.TestCase):
 def test_candidate_metadata_and_source(self):
  from portfolio_server.store import validate_registry, Invalid
  x=catalog()
  p=x['projects'][0]
  p['priorityRank']=1
  item=p['items'][0]
  item['roadmapSprint']=0
  item['source']='https://github.com/nicolasschirmer-lab/citadel/blob/'+'a'*40+'/backlog/citadel.json'
  p['items'].append(dict(item,ref='X-002',parent='X-001'))
  self.assertEqual(validate_registry(x),x)
  import copy
  for patch in [{'parent':'ABSENT'},{'parent':'X-002'},{'roadmapSprint':-1},{'source':'https://github.com/nicolasschirmer-lab/citadel/tree/migration/backlog'}]:
   bad=copy.deepcopy(x);bad['projects'][0]['items'][1].update(patch)
   with self.assertRaises(Invalid):validate_registry(bad)
  bad=copy.deepcopy(x);bad['projects'][0]['priorityRank']=0
  with self.assertRaises(Invalid):validate_registry(bad)


class ModelionRegistrySchemaTest(unittest.TestCase):
 def test_modelion_immutable_source(self):
  from portfolio_server.store import validate_registry, Invalid
  x=catalog();item=x['projects'][0]['items'][0]
  item['source']='https://github.com/nicolasschirmer-lab/modelion/blob/'+'a'*40+'/backlog/modelion.json'
  self.assertEqual(validate_registry(x),x)
  item['source']='https://github.com/nicolasschirmer-lab/modelion/blob/main/backlog/modelion.json'
  with self.assertRaises(Invalid):validate_registry(x)


class SentinellePilotEvidenceTest(unittest.TestCase):
 def test_candidate_evidence_is_pinned(self):
  from portfolio_server.store import validate_registry, Invalid
  x=catalog();item=x['projects'][0]['items'][0]
  item['evidence']='https://github.com/nicolasschirmer-lab/sentinelle/blob/'+'a'*40+'/docs/MODELION-REC.md'
  self.assertEqual(validate_registry(x),x)
  item['evidence']='https://github.com/nicolasschirmer-lab/sentinelle/blob/main/docs/MODELION-REC.md'
  with self.assertRaises(Invalid):validate_registry(x)

if __name__=='__main__':unittest.main()
