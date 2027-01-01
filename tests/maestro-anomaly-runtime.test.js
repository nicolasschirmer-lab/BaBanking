import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openAnomalyStore} from '../src/core/maestro-anomaly-store.js';
import {createAnomalyRuntime} from '../src/core/maestro-anomaly-runtime.js';
test('runtime persists cycles, resumes without duplicate dispatch and stops on journal failure',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'anomaly-runtime-')),filename=join(dir,'db'),scope={tenantId:'t',projectId:'p'},at='2026-12-31T10:00:00Z';
 const store=openAnomalyStore({filename});
 const e=store.record({...scope,runId:'r',key:'k',agent:'architecte',code:'SUBMISSION_UNCERTAIN'},at);store.close();
 let timer,denyRecord=false,denyTick=false,calls=0;
 const options={filename,scope,agents:{architecte:{submit:async()=>{calls++}}},authorize:p=>!(denyRecord&&p.action==='scheduler:record')&&!(denyTick&&p.action==='scheduler:tick'),schedule:fn=>{timer=fn;return 1},cancel:()=>{timer=null},now:()=>at};
 const fire=async()=>{const fn=timer;timer=null;fn();for(let i=0;i<30;i++)await Promise.resolve();};
 let r=createAnomalyRuntime(options);
 try{
 assert.equal(r.start(),true);await fire();assert.equal(calls,1);assert.equal(r.history().length,1);
 assert.equal(r.stop(),true);r.close();r=createAnomalyRuntime(options);
 assert.equal(r.history().length,1);r.start();await fire();assert.equal(calls,1);assert.equal(r.history().length,2);
 denyTick=true;await fire();assert.equal(r.status().active,false);assert.equal(r.history()[0].state,'blocked');
 denyTick=false;r.start();denyRecord=true;await fire();assert.equal(r.status().journalHealthy,false);
 await fire();assert.equal(r.status().active,false);assert.equal(r.start(),false);assert.equal(calls,1);
 assert.equal(r.history().length,3);
 }finally{if(r.status().active)r.stop();r.close();rmSync(dir,{recursive:true,force:true});}
});

test('configured external agent is driven by scheduler with verified evidence',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'anomaly-external-')),filename=join(dir,'db'),scope={tenantId:'t',projectId:'p'},at='2026-12-31T10:00:00Z';
 const store=openAnomalyStore({filename});store.record({...scope,runId:'r',key:'k',agent:'architecte',code:'SUBMISSION_UNCERTAIN'},at);
 let timer,claim;const calls=[];
 const options={filename,scope,agentConfig:{architecte:{baseUrl:'https://agent.example/v1',token:'fixture'}},authorize:()=>true,verify:({evidence})=>evidence.receipt==='fixture-proof',verifyCompletion:()=>true,schedule:fn=>{timer=fn;return 1},cancel:()=>{timer=null},now:()=>at,fetchImpl:async(url,request)=>{calls.push(String(url));assert.equal(request.headers.Authorization,'Bearer fixture');const p=JSON.parse(request.body);if(String(url).endsWith('/submit')){claim=p;return new Response(null,{status:202});}return Response.json({...claim,actor:'architecte-fixture',receipt:'fixture-proof',at,outcome:'success'});}};
 assert.throws(()=>createAnomalyRuntime({...options,agents:{}}),/AMBIGUOUS_AGENT_CONFIG/);
 assert.throws(()=>createAnomalyRuntime({...options,verify:undefined}),/EVIDENCE_VERIFIERS_REQUIRED/);
 const runtime=createAnomalyRuntime(options);
 const fire=async()=>{const fn=timer;timer=null;fn();for(let i=0;i<100&&runtime.status().inFlight;i++)await new Promise(resolve=>setImmediate(resolve));assert.equal(runtime.status().inFlight,false);};
 try{assert.equal(runtime.start(),true);await fire();await fire();assert.deepEqual(calls,['https://agent.example/v1/submit','https://agent.example/v1/lookup']);assert.equal(store.list(scope)[0].status,'diagnosing');assert.equal(runtime.history().length,2);}
 finally{runtime.stop();runtime.close();store.close();rmSync(dir,{recursive:true,force:true});}
});
