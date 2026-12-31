import {test} from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openAgentMissionStore} from '../src/core/maestro-agent-mission-store.js';
import {openAgentMandateStore} from '../src/core/maestro-agent-mandate-store.js';
import {createAgentServer} from '../src/core/maestro-agent-server.js';
const scope={tenantId:'t',projectId:'p'};
const claim=(id,change={})=>{const c={action:'claimed',agent:'architecte',...scope,anomalyId:id,expectedVersion:0,operation:'diagnose',...change};return {...c,idempotencyKey:JSON.stringify([c.tenantId,c.projectId,c.anomalyId,c.expectedVersion,c.operation])};};
function fixture(t){
 const dir=mkdtempSync(join(tmpdir(),'maestro-recovery-')),filename=join(dir,'db');
 let at=1000,allowRecovery=true,missions;
 const mandates=openAgentMandateStore({filename,now:()=>at,authorizeAdmin:({actor})=>actor==='admin'});
 const authorizeRecovery=x=>allowRecovery&&x.action==='recovery:list'&&x.tenantId==='t'&&x.projectId==='p'&&x.agent==='architecte';
 const open=()=>openAgentMissionStore({filename,agent:'architecte',authorize:mandates.authorize,authorizeRecovery});
 missions=open();
 t.after(()=>{missions?.close();mandates.close();rmSync(dir,{recursive:true,force:true});});
 return {dir,filename,mandates,authorizeRecovery,get missions(){return missions;},time:x=>{at=x;},allow:x=>{allowRecovery=x;},restart(){missions.close();missions=open();},reserve(c){mandates.issue('admin',c,2000);missions.reserve(c);}};
}
test('after restart recovery distinguishes reserved, running, completed and other scope',t=>{
 const f=fixture(t),a=claim('a'),b=claim('b'),c=claim('c'),d=claim('d',{projectId:'foreign'});
 for(const v of [a,b,c,d])f.reserve(v);
 f.missions.claim(b);f.missions.claim(c);f.missions.complete(c,{...c,actor:'agent',receipt:'private-proof',at:'2026-12-31T12:00:00Z',outcome:'success'});
 f.restart();
 const result=f.missions.recoveryPage(scope);
 assert.deepEqual(result.entries.map(x=>[x.claim.anomalyId,x.disposition]),[['a','resume_reserved'],['b','reconcile_running']]);
 assert.equal(result.hasMore,false);assert.doesNotMatch(JSON.stringify(result),/private-proof|foreign/);
 assert.equal(f.missions.claim(b),false);assert.equal(f.missions.claim(a),true);
 assert.deepEqual(f.missions.recoveryPage(scope).entries.map(x=>x.disposition),['reconcile_running','reconcile_running']);
});
test('recovery requires separate explicit scope authorization and never widens scope',t=>{
 const f=fixture(t);f.reserve(claim('a'));
 assert.throws(()=>f.missions.recoveryPage({tenantId:'t',projectId:'foreign'}),/FORBIDDEN/);
 assert.throws(()=>f.missions.recoveryPage({tenantId:'other',projectId:'p'}),/FORBIDDEN/);
 f.allow(false);assert.throws(()=>f.missions.recoveryPage(scope),/FORBIDDEN/);
 f.allow(true);for(const opts of [{limit:0},{limit:257},{after:-1}])assert.throws(()=>f.missions.recoveryPage(scope,opts),/INVALID_RECOVERY_SCOPE/);
 const unconfigured=openAgentMissionStore({filename:f.filename,agent:'architecte',authorize:f.mandates.authorize});try{assert.throws(()=>unconfigured.recoveryPage(scope),/FORBIDDEN/);}finally{unconfigured.close();}
});
test('pagination includes denied rows without leaking mandate data',t=>{
 const f=fixture(t);const a=claim('revoked'),b=claim('expired'),c=claim('live');f.reserve(a);f.reserve(b);f.mandates.revoke('admin',a);f.time(1500);f.mandates.issue('admin',c,2500);f.missions.reserve(c);f.time(2000);
 const first=f.missions.recoveryPage(scope,{limit:2});assert.equal(first.denied,2);assert.equal(first.entries.length,0);assert.equal(first.hasMore,true);
 assert.doesNotMatch(JSON.stringify(first),/revoked|expired/);
 const second=f.missions.recoveryPage(scope,{after:first.nextCursor,limit:2});assert.deepEqual(second.entries.map(x=>x.claim.anomalyId),['live']);assert.equal(second.hasMore,false);
});
test('local agent server explicitly requeues reserved only and never reruns running after restart',async t=>{
 const f=fixture(t),a=claim('a'),b=claim('b'),c=claim('c');for(const v of [a,b,c])f.reserve(v);f.missions.claim(b);
 f.restart();const keyPath=join(f.dir,'tls.key'),certPath=join(f.dir,'tls.crt');
 execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',keyPath,'-out',certPath,'-days','1','-subj','/CN=localhost','-addext','subjectAltName=DNS:localhost'],{stdio:'ignore'});
 const pair=generateKeyPairSync('ed25519'),calls=[];
 const server=createAgentServer({filename:f.filename,agent:'architecte',actor:'local-agent',token:'a'.repeat(64),tls:{key:readFileSync(keyPath),cert:readFileSync(certPath)},privateKey:pair.privateKey.export({format:'pem',type:'pkcs8'}),authorize:f.mandates.authorize,authorizeRecovery:f.authorizeRecovery,maxPending:1,handlers:{diagnose:async v=>{calls.push(v.anomalyId);return {outcome:'success',receipt:'test-proof-'+v.anomalyId};}}});
 const drain=async()=>{for(let i=0;i<200&&(server.status().active||server.status().pending);i++)await new Promise(r=>setTimeout(r,5));assert.equal(server.status().active+server.status().pending,0);};
 try{
  const first=server.recover(scope,{limit:10});assert.equal(first.queued,1);assert.equal(first.hasMore,true);assert.throws(()=>server.recover(scope),/QUEUE_FULL/);
  await drain();const second=server.recover(scope,{after:first.nextCursor});assert.equal(second.queued,0);assert.equal(second.reconcile[0].anomalyId,'b');
  const third=server.recover(scope,{after:second.nextCursor});assert.equal(third.queued,1);await drain();
  assert.deepEqual(calls,['a','c']);assert.equal(f.missions.lookup(b).state,'running');
  assert.equal(f.missions.lookup(a).state,'completed');assert.equal(f.missions.lookup(c).state,'completed');
  const repeat=server.recover(scope);assert.equal(repeat.queued,0);assert.deepEqual(repeat.reconcile.map(x=>x.anomalyId),['b']);
 }finally{await drain();await server.close();}
});
