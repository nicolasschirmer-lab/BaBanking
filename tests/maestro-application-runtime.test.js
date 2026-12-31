import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openTaskStore} from '../src/core/maestro-task-store.js';
import {openMaestroApplication} from '../src/core/maestro-application-runtime.js';
test('integrated application exposes persisted verdicts only to authorized users',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-app-')),filename=join(dir,'db'),commit='a'.repeat(40);
 const task={tenantId:'t',projectId:'p',runId:'r',key:'k',agent:'sentinelle'};
 const store=openTaskStore({filename});
 try{store.register(task);store.bindCommit(task,commit);assert.equal(store.claim(task,0),true);store.record(task,1,{...task,action:'confirm',receipt:'fixture-receipt',controlResult:'failure'});store.register({...task,tenantId:'other'});}finally{store.close();}
 const app=openMaestroApplication({filename,authorizeAdmin:()=>true,authorizeEngine:()=>false,verifyIdentity:async()=>({issuer:'trusted',subject:'u'}),token:'fixture',repository:'owner/repo',ref:'feature/maestro',fetchImpl:()=>assert.fail('read must not call GitHub')});
 try{
 app.security.registerUser('admin',{issuer:'trusted',subject:'u',id:'u',tenantId:'t'});
 app.security.grant('admin',{userId:'u',tenantId:'t',projectId:'p',action:'dashboard:read'});
 app.server.listen(0,'127.0.0.1');await once(app.server,'listening');
 const base='http://127.0.0.1:'+app.server.address().port+'/api/maestro/';
 const login=await fetch(base+'login',{method:'POST',headers:{'content-type':'application/json'},body:'{"assertion":"fixture"}'});assert.equal(login.status,200);
 const {token}=await login.json(),headers={authorization:'Bearer '+token};
 const read=()=>fetch(base+'dashboard?projectId=p',{headers});
 assert.equal((await read()).status,403);
 app.security.grant('admin',{...task,userId:'u',action:'task:read'});
 const r=await read();assert.equal(r.status,200);const data=await r.json();assert.equal(data.totalTasks,1);assert.equal(data.tasks[0].quality,'NO_GO');
 await assert.rejects(app.engine.prepare(task,commit),/FORBIDDEN/);
 }finally{await app.close();rmSync(dir,{recursive:true,force:true});}
});

test('uncertain dispatch persists a diagnostic visible only with anomaly grant',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-diagnostic-')),filename=join(dir,'db'),commit='a'.repeat(40);
 const task={tenantId:'t',projectId:'p',runId:'r',key:'k',agent:'architecte'};
 const store=openTaskStore({filename});try{store.register(task);store.bindCommit(task,commit);}finally{store.close();}
 const app=openMaestroApplication({filename,authorizeAdmin:()=>true,authorizeEngine:()=>true,verifyIdentity:async()=>({issuer:'trusted',subject:'u'}),token:'fixture',repository:'owner/repo',ref:'feature/maestro',fetchImpl:async()=>{throw Error('fixture network failure');}});
 try{
 const result=await app.engine.advance(task);assert.equal(result.reason,'SUBMISSION_UNCERTAIN');
 app.security.registerUser('admin',{issuer:'trusted',subject:'u',id:'u',tenantId:'t'});
 app.server.listen(0,'127.0.0.1');await once(app.server,'listening');
 const base='http://127.0.0.1:'+app.server.address().port+'/api/maestro/';
 const login=await fetch(base+'login',{method:'POST',headers:{'content-type':'application/json'},body:'{"assertion":"fixture"}'});
 const {token}=await login.json(),headers={authorization:'Bearer '+token};
 const read=()=>fetch(base+'anomalies?projectId=p',{headers});
 assert.equal((await read()).status,403);
 app.security.grant('admin',{userId:'u',tenantId:'t',projectId:'p',action:'anomaly:read'});
 const response=await read();assert.equal(response.status,200);const data=await response.json();
 assert.equal(data.entries.length,1);assert.equal(data.entries[0].agent,'architecte');assert.equal(data.entries[0].status,'open');assert.equal(data.entries[0].history[0].runId,'r');
 assert.equal(JSON.stringify(data).includes('fixture network failure'),false);
 }finally{await app.close();rmSync(dir,{recursive:true,force:true});}
});

test('application automation is opt-in and shares durable diagnostic storage',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-app-auto-')),filename=join(dir,'db'),commit='a'.repeat(40);
 const task={tenantId:'t',projectId:'p',runId:'r',key:'k',agent:'architecte'};
 const store=openTaskStore({filename});try{store.register(task);store.bindCommit(task,commit);}finally{store.close();}
 let timer,calls=0;
 const app=openMaestroApplication({filename,authorizeAdmin:()=>true,authorizeEngine:()=>true,verifyIdentity:async()=>({issuer:'trusted',subject:'u'}),token:'fixture',repository:'owner/repo',ref:'feature/maestro',fetchImpl:async()=>{throw Error('fixture');},anomalyAutomation:{scope:{tenantId:'t',projectId:'p'},authorize:()=>true,agents:{architecte:{submit:async()=>{calls++}}},schedule:fn=>{timer=fn;return 1},cancel:()=>{timer=null}}});
 try{
 assert.equal(app.automation.status().active,false);
 assert.equal((await app.engine.advance(task)).reason,'SUBMISSION_UNCERTAIN');
 assert.equal(calls,0);assert.equal(app.automation.start(),true);
 await assert.rejects(app.close(),/STOP_SCHEDULER_FIRST/);
 const fn=timer;timer=null;fn();for(let i=0;i<30;i++)await Promise.resolve();
 assert.equal(calls,1);assert.equal(app.automation.history()[0].processed,1);
 assert.equal(app.automation.stop(),true);assert.equal(timer,null);
 }finally{if(app.automation.status().active)app.automation.stop();await app.close();rmSync(dir,{recursive:true,force:true});}
});
