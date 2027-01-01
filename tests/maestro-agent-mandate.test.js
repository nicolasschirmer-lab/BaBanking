import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openAgentMandateStore} from '../src/core/maestro-agent-mandate-store.js';
import {openAgentMissionStore} from '../src/core/maestro-agent-mission-store.js';
import {createAgentMissionExecutor} from '../src/core/maestro-agent-mission-executor.js';
import {createAnomalyAgentAdapter} from '../src/core/maestro-anomaly-agent-adapter.js';
const claim=(over={})=>{const c={action:'claimed',agent:'architecte',tenantId:'t',projectId:'p',anomalyId:'a',expectedVersion:0,operation:'diagnose',...over};return {...c,idempotencyKey:JSON.stringify([c.tenantId,c.projectId,c.anomalyId,c.expectedVersion,c.operation])};};
function fixture(t){
 const dir=mkdtempSync(join(tmpdir(),'maestro-mandate-')),filename=join(dir,'db');
 let at=1000,store;
 const open=()=>openAgentMandateStore({filename,now:()=>at,authorizeAdmin:x=>x.actor==='admin'&&x.tenantId==='t'&&x.projectId==='p'});
 store=open();t.after(()=>{store.close();rmSync(dir,{recursive:true,force:true});});
 return {get store(){return store;},filename,time:x=>{at=x;},restart(){store.close();store=open();}};
}
test('mission mandate is explicit, persistent, exact scope and phase only',t=>{
 const f=fixture(t),s=f.store,c=claim();
 assert.equal(s.authorize({...c,action:'submit'}),false);
 assert.throws(()=>s.issue('guest',c,2000),/FORBIDDEN/);
 assert.equal(s.issue('admin',c,2000),true);assert.equal(s.issue('admin',c,2000),false);
 f.restart();for(const phase of ['submit','reserve','execute','complete','lookup'])assert.equal(f.store.authorize({...c,action:phase}),true);
 assert.equal(f.store.authorize({action:'execute',claim:c}),true);
 assert.equal(f.store.authorize({operation:'lookup',claim:c}),true);
 assert.equal(f.store.authorize({operation:'lookup',action:'execute',claim:c}),false);
 for(const delta of [{projectId:'other'},{tenantId:'other'},{anomalyId:'other'},{expectedVersion:1},{operation:'repair'},{agent:'sentinelle',operation:'qualify'}])assert.equal(f.store.authorize({...claim(delta),action:'submit'}),false);
 assert.equal(f.store.authorize({...c,action:'scheduler:start'}),false);
 assert.equal(f.store.history('admin',c).length,1);
});
test('mandate expiry and revocation cannot be extended or silently resurrected',t=>{
 const f=fixture(t),c=claim(),s=f.store;
 for(const expiresAt of [1000,1000+3600001,NaN])assert.throws(()=>s.issue('admin',c,expiresAt),/INVALID_EXPIRY/);
 s.issue('admin',c,2000);assert.throws(()=>s.issue('admin',c,3000),/MANDATE_ALREADY_ISSUED/);
 f.time(2000);assert.equal(s.authorize({...c,action:'lookup'}),false);assert.throws(()=>s.issue('admin',c,3000),/MANDATE_ALREADY_ISSUED/);
 const n=claim({expectedVersion:1});s.issue('admin',n,3000);assert.equal(s.revoke('admin',n),true);assert.equal(s.revoke('admin',n),false);
 f.restart();assert.equal(f.store.authorize({...n,action:'execute'}),false);assert.throws(()=>f.store.issue('admin',n,3000),/MANDATE_ALREADY_ISSUED/);
 assert.deepEqual(f.store.history('admin',c).map(x=>x.operation),['issue','issue','revoke']);
 assert.throws(()=>f.store.history('guest',c),/FORBIDDEN/);
});
test('mandate rejects wrong agent role or invented idempotency key',t=>{
 const {store:s}=fixture(t);assert.throws(()=>s.issue('admin',claim({agent:'eclaireur'}),2000),/INVALID_MISSION/);
 assert.throws(()=>s.issue('admin',{...claim(),idempotencyKey:'bad'},2000),/INVALID_MISSION/);
 assert.equal(s.history('admin',claim()).length,0);
});
test('post-revocation agent lookup cannot return evidence',async t=>{
 const {store:s}=fixture(t),c=claim();s.issue('admin',c,2000);
 const a=createAnomalyAgentAdapter({agent:c.agent,authorize:s.authorize,transport:{submit:async()=>{},lookup:async()=>{s.revoke('admin',c);return {...c,receipt:'secret-result',outcome:'success'};}}});
 await assert.rejects(a.lookup(c),/FORBIDDEN/);
 assert.doesNotMatch(JSON.stringify(s.history('admin',c)),/secret-result/);
});
test('revocation after submission is uncertain and cannot imply success',async t=>{
 const {store:s}=fixture(t),c=claim();s.issue('admin',c,2000);
 let submissions=0;
 const a=createAnomalyAgentAdapter({agent:c.agent,authorize:s.authorize,transport:{submit:async()=>{submissions++;s.revoke('admin',c);},lookup:async()=>null}});
 await assert.rejects(a.submit(c),/AUTHORIZATION_CHANGED/);await assert.rejects(a.submit(c),/FORBIDDEN/);assert.equal(submissions,1);
});
for(const where of ['handler','signer'])test('mission executor blocks completion after revocation during '+where,async t=>{
 const {store:s,filename}=fixture(t),c=claim();s.issue('admin',c,2000);
 const missions=openAgentMissionStore({filename,agent:c.agent,authorize:s.authorize});t.after(()=>missions.close());
 missions.reserve(c);let handlerCalls=0,signs=0;
 const executor=createAgentMissionExecutor({agent:c.agent,actor:'agent-local',store:missions,authorize:s.authorize,handlers:{diagnose:async()=>{handlerCalls++;if(where==='handler')s.revoke('admin',c);return {receipt:'proof',outcome:'success'};}},signEvidence:async()=>{signs++;if(where==='signer')s.revoke('admin',c);return 'test-signature';}});
 assert.deepEqual(await executor.execute(c),{state:'uncertain',reason:'AUTHORIZATION_CHANGED'});
 assert.equal(signs,where==='handler'?0:1);assert.equal(handlerCalls,1);
 assert.throws(()=>missions.lookup(c),/FORBIDDEN/);
 assert.deepEqual(await executor.execute(c),{state:'blocked',reason:'FORBIDDEN'});assert.equal(handlerCalls,1);
});
test('exact mandate can run a local simulated mission once',async t=>{
 const {store:s,filename}=fixture(t),c=claim();s.issue('admin',c,2000);
 const missions=openAgentMissionStore({filename,agent:c.agent,authorize:s.authorize});t.after(()=>missions.close());missions.reserve(c);let calls=0;
 const executor=createAgentMissionExecutor({agent:c.agent,actor:'agent-local',store:missions,authorize:s.authorize,handlers:{diagnose:async()=>{calls++;return {receipt:'test-proof',outcome:'success'};}},signEvidence:async()=> 'test-signature'});
 assert.deepEqual(await executor.execute(c),{state:'completed',outcome:'success'});assert.equal(missions.lookup(c).evidence.receipt,'test-proof');
 assert.deepEqual(await executor.execute(c),{state:'unchanged'});assert.equal(calls,1);
});
