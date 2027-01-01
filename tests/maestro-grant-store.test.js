import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {openGrantStore} from '../src/core/maestro-grant-store.js';
test('grants survive restart and audit records only authorized changes',()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-grants-')),filename=join(dir,'db');
 const open=()=>openGrantStore({filename,authorize:x=>x.actor==='admin'&&x.tenantId==='t',now:()=>123});
 const g={userId:'u',tenantId:'t',projectId:'p',action:'dashboard:read'};
 let store=open();
 try{
 assert.throws(()=>store.grant('guest',g),/FORBIDDEN/);
 assert.throws(()=>store.grant('admin',{...g,tenantId:'other'}),/FORBIDDEN/);
 assert.equal(store.grant('admin',g),true);assert.equal(store.grant('admin',g),false);
 store.close();store=open();assert.deepEqual(store.findGrants(g),[g]);
 assert.deepEqual(store.findGrants({...g,projectId:'other'}),[]);
 assert.equal(store.revoke('admin',g),true);assert.equal(store.revoke('admin',g),false);
 store.close();store=open();assert.deepEqual(store.findGrants(g),[]);
 const db=new DatabaseSync(filename,{readOnly:true});try{assert.deepEqual(db.prepare('SELECT operation,actor,at FROM grant_audit ORDER BY seq').all().map(x=>({...x})),[{operation:'grant',actor:'admin',at:123},{operation:'revoke',actor:'admin',at:123}]);}finally{db.close();}
 }finally{store.close();rmSync(dir,{recursive:true,force:true});}
});

test('audit history is scoped, authorized and paginated',()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-audit-'));
 const store=openGrantStore({filename:join(dir,'db'),authorize:x=>x.actor==='admin'||(x.actor==='auditor'&&x.operation==='audit:read'&&x.tenantId==='t'&&x.projectId==='p')});
 const g={userId:'u',tenantId:'t',projectId:'p',action:'dashboard:read'};
 try{
 store.grant('admin',g);store.grant('admin',{...g,projectId:'other'});store.grant('admin',{...g,tenantId:'other'});store.revoke('admin',g);
 assert.throws(()=>store.history('guest',g),/FORBIDDEN/);
 assert.throws(()=>store.history('auditor',{...g,projectId:'other'}),/FORBIDDEN/);
 assert.throws(()=>store.history('auditor',{...g,tenantId:'other'}),/FORBIDDEN/);
 assert.throws(()=>store.history('auditor',g,{limit:501}),/INVALID_SCOPE/);
 const first=store.history('auditor',g,{limit:1});assert.equal(first.length,1);assert.equal(first[0].operation,'grant');
 const next=store.history('auditor',g,{after:first[0].seq});assert.equal(next.length,1);assert.equal(next[0].operation,'revoke');assert.deepEqual(next[0].grant,g);
 assert.deepEqual(store.history('auditor',g,{after:next[0].seq}),[]);
 }finally{store.close();rmSync(dir,{recursive:true,force:true});}
});

test('delegation authorization receives exact expiry and cannot be extended by input mutation',t=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-delegation-expiry-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const root={userId:'owner',tenantId:'t',projectId:'p',action:'dashboard:read'};
 const input={...root,userId:'reader',delegatorId:'owner',expiresAt:2000};
 let approvedExpiry;
 const store=openGrantStore({filename:join(dir,'db'),now:()=>1000,isPrincipalActive:()=>true,authorize:request=>{
  if(request.actor!=='admin')return false;
  if(request.operation==='delegate'){
   approvedExpiry=request.expiresAt;
   input.expiresAt=3000;
   return request.expiresAt===undefined||request.expiresAt<=2000;
  }
  return true;
 }});
 try{
  store.grant('admin',root);
  assert.equal(store.delegate('admin',input),true);
  assert.equal(approvedExpiry,2000);
  assert.equal(store.delegationHistory('admin',root)[0].expiresAt,2000);
 }finally{store.close();}
});

test('policy can reject a delegation shorter than system maximum without persisting it',t=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-delegation-policy-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const root={userId:'owner',tenantId:'t',projectId:'p',action:'dashboard:read'};
 const store=openGrantStore({filename:join(dir,'db'),now:()=>1000,isPrincipalActive:()=>true,authorize:r=>r.actor==='admin'&&(r.operation!=='delegate'||r.expiresAt===undefined||r.expiresAt<=2000)});
 try{
  store.grant('admin',root);
  assert.throws(()=>store.delegate('admin',{...root,userId:'reader',delegatorId:'owner',expiresAt:3000}),/FORBIDDEN/);
  assert.deepEqual(store.findGrants({...root,userId:'reader'}),[]);assert.deepEqual(store.delegationHistory('admin',root),[]);
 }finally{store.close();}
});

test('delegated grant that expires while verifying principals is not returned',t=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-expiry-during-read-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const root={userId:'owner',tenantId:'t',projectId:'p',action:'dashboard:read'},reader={...root,userId:'reader'};
 let at=1000,advance=false;
 const store=openGrantStore({filename:join(dir,'db'),now:()=>at,authorize:()=>true,isPrincipalActive:({id})=>{if(advance&&id==='owner')at=2000;return true;}});
 try{store.grant('admin',root);store.delegate('admin',{...reader,delegatorId:'owner',expiresAt:2000});assert.deepEqual(store.findGrants(reader),[reader]);advance=true;assert.deepEqual(store.findGrants(reader),[]);}finally{store.close();}
});

test('parent revocation by another SQLite connection during identity check suppresses stale child grant',t=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-delegation-concurrent-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const root={userId:'owner',tenantId:'t',projectId:'p',action:'dashboard:read'},reader={...root,userId:'reader'};
 const filename=join(dir,'db'),opts={filename,now:()=>1000,authorize:()=>true};let revoke=false;
 const other=openGrantStore({...opts,isPrincipalActive:()=>true});
 const store=openGrantStore({...opts,isPrincipalActive:({id})=>{if(revoke&&id==='owner'){revoke=false;other.revoke('admin',root);}return true;}});
 try{
  store.grant('admin',root);store.delegate('admin',{...reader,delegatorId:'owner',expiresAt:2000});revoke=true;
  assert.deepEqual(store.findGrants(reader),[]);assert.equal(store.delegationHistory('admin',root).at(-1).operation,'parent:revoke');
 }finally{store.close();other.close();}
});
