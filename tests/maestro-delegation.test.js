import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openGrantStore} from '../src/core/maestro-grant-store.js';
import {openSecurityRuntime} from '../src/core/maestro-security-runtime.js';
import {createAnomalyAccess} from '../src/core/maestro-anomaly-access.js';

const root={userId:'owner',tenantId:'t',projectId:'p',action:'anomaly:read'};
const delegation={...root,userId:'reader',delegatorId:'owner',expiresAt:2000};
const result={userId:'reader',tenantId:'t',projectId:'p',action:'anomaly:read'};
function fixture(t){
 const dir=mkdtempSync(join(tmpdir(),'maestro-delegation-')),filename=join(dir,'db');
 const active=new Set(['owner','reader','other']);
 let at=1000,store;
 const policy=x=>x.actor==='admin'&&x.tenantId==='t'&&x.projectId==='p';
 const open=()=>openGrantStore({filename,authorize:policy,now:()=>at,isPrincipalActive:({id,tenantId})=>tenantId==='t'&&active.has(id)});
 store=open();t.after(()=>{store.close();rmSync(dir,{recursive:true,force:true});});
 return {get store(){return store;},setTime:x=>{at=x;},active,restart(){store.close();store=open();}};
}
test('exact scope read delegation persists and has no implicit operations',t=>{
 const f=fixture(t),s=f.store;
 assert.equal(s.grant('admin',root),true);
 assert.equal(s.delegate('admin',delegation),true);
 assert.equal(s.delegate('admin',delegation),false);
 f.restart();assert.deepEqual(f.store.findGrants(result),[result]);
 assert.deepEqual(f.store.findGrants({...result,projectId:'q'}),[]);
 assert.deepEqual(f.store.findGrants({...result,tenantId:'b'}),[]);
 assert.deepEqual(f.store.findGrants({...result,userId:'other'}),[]);
 assert.equal(f.store.delegationHistory('admin',root).length,1);
});
test('delegation forbids unauthorized actor, other project, other action, chains and privileged control',t=>{
 const {store:s}=fixture(t);s.grant('admin',root);
 assert.throws(()=>s.delegate('owner',delegation),/FORBIDDEN/);
 assert.throws(()=>s.delegate('admin',{...delegation,projectId:'q'}),/FORBIDDEN/);
 assert.throws(()=>s.delegate('admin',{...delegation,tenantId:'b'}),/FORBIDDEN/);
 assert.throws(()=>s.delegate('admin',{...delegation,action:'dashboard:read'}),/FORBIDDEN/);
 s.grant('admin',{...root,action:'supervision:control'});
 assert.throws(()=>s.delegate('admin',{...delegation,action:'supervision:control'}),/INVALID_DELEGATION/);
 assert.throws(()=>s.delegate('admin',{...delegation,userId:'owner'}),/INVALID_DELEGATION/);
 s.delegate('admin',delegation);
 assert.throws(()=>s.delegate('admin',{...delegation,userId:'other',delegatorId:'reader'}),/FORBIDDEN/);
 assert.equal(s.delegationHistory('admin',root).length,1);
});
test('expiry is bounded and denial occurs on exact expiry',t=>{
 const f=fixture(t),s=f.store;s.grant('admin',root);
 for(const expiresAt of [1000,999,NaN,1000+86400001])assert.throws(()=>s.delegate('admin',{...delegation,expiresAt}),/INVALID_EXPIRY/);
 s.delegate('admin',delegation);f.setTime(1999);assert.deepEqual(s.findGrants(result),[result]);
 f.setTime(2000);assert.deepEqual(s.findGrants(result),[]);f.restart();assert.deepEqual(f.store.findGrants(result),[]);
});
test('direct parent revocation cascades durably and regrant never resurrects delegation',t=>{
 const f=fixture(t),s=f.store;s.grant('admin',root);s.delegate('admin',delegation);
 s.revoke('admin',root);assert.deepEqual(s.findGrants(result),[]);
 s.grant('admin',root);f.restart();assert.deepEqual(f.store.findGrants(result),[]);
 assert.deepEqual(f.store.delegationHistory('admin',root).map(x=>x.operation),['delegate','parent:revoke']);
 assert.equal(f.store.delegate('admin',delegation),true);
 assert.equal(f.store.revokeDelegation('admin',delegation),true);
 assert.equal(f.store.revokeDelegation('admin',delegation),false);
 assert.deepEqual(f.store.findGrants(result),[]);
 assert.throws(()=>f.store.delegationHistory('reader',root),/FORBIDDEN/);
 assert.deepEqual(f.store.delegationHistory('admin',root,{after:2,limit:1}).map(x=>x.operation),['delegate']);
});
test('task delegation cannot change run, key or agent',t=>{
 const {store:s}=fixture(t);
 const task={...root,action:'task:read',runId:'run',key:'key',agent:'architecte'};
 s.grant('admin',task);const d={...task,userId:'reader',delegatorId:'owner',expiresAt:2000};
 for(const delta of [{runId:'other'},{key:'other'},{agent:'eclaireur'}])assert.throws(()=>s.delegate('admin',{...d,...delta}),/FORBIDDEN/);
 s.delegate('admin',d);
 assert.deepEqual(s.findGrants(result),[{...task,userId:'reader'}]);
});
test('inactive parent or recipient blocks delegation and suspends existing rights',t=>{
 const f=fixture(t),s=f.store;s.grant('admin',root);
 f.active.delete('owner');assert.throws(()=>s.delegate('admin',delegation),/FORBIDDEN/);
 f.active.add('owner');s.delegate('admin',delegation);f.active.delete('owner');assert.deepEqual(s.findGrants(result),[]);
 f.active.add('owner');f.active.delete('reader');assert.deepEqual(s.findGrants(result),[]);
});
test('delegation revoked during async anomaly collection never discloses result',async t=>{
 const {store:s}=fixture(t);s.grant('admin',root);s.delegate('admin',delegation);
 const read=createAnomalyAccess({sessions:{authenticate:async()=>({id:'reader',tenantId:'t'})},findGrants:s.findGrants,listAnomalies:async()=>{s.revokeDelegation('admin',delegation);return [{tenantId:'t',projectId:'p',id:'sensitive'}];}});
 await assert.rejects(read({credential:'synthetic-secret',projectId:'p'}),/FORBIDDEN/);
 assert.deepEqual(s.delegationHistory('admin',root).map(x=>x.operation),['delegate','delegation:revoke']);
 assert.doesNotMatch(JSON.stringify(s.delegationHistory('admin',root)),/synthetic-secret|sensitive/);
});
test('a direct grant remains distinct from a delegated grant',t=>{
 const {store:s}=fixture(t);s.grant('admin',root);s.grant('admin',result);s.delegate('admin',delegation);
 assert.deepEqual(s.findGrants(result),[result]);
 s.revokeDelegation('admin',delegation);assert.deepEqual(s.findGrants(result),[result]);
});

test('security runtime resolves delegated dashboard permissions with registered identities',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-delegation-runtime-'));
 const r=openSecurityRuntime({filename:join(dir,'db'),authorizeAdmin:x=>x.actor==='admin'&&x.tenantId==='t',verifyIdentity:async subject=>({issuer:'trusted',subject}),listTaskScopes:async()=>[],orchestrator:{status:async()=>assert.fail('unexpected task')}});
 t.after(()=>{r.close();rmSync(dir,{recursive:true,force:true});});
 for(const id of ['owner','reader'])r.registerUser('admin',{issuer:'trusted',subject:id,id,tenantId:'t'});
 const {token}=await r.login('reader');const args={credential:token,projectId:'p'};
 const g={...root,action:'dashboard:read'},d={...delegation,action:'dashboard:read',expiresAt:Date.now()+60000};
 r.grant('admin',g);await assert.rejects(r.readDashboard(args),/FORBIDDEN/);
 r.delegateGrant('admin',d);assert.equal((await r.readDashboard(args)).totalTasks,0);
 r.revokeGrant('admin',g);await assert.rejects(r.readDashboard(args),/FORBIDDEN/);
 assert.equal(r.delegationHistory('admin',g).length,2);
});
