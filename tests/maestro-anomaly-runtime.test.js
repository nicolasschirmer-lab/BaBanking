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
