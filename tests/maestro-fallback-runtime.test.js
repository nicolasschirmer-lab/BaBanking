import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openFallbackRuntime} from '../src/core/maestro-fallback-runtime.js';
const scope={tenantId:'t',projectId:'p',runId:'fallback'};
const work={items:[{id:'a',authorized:true,ready:true,dependencies:[]}],blockers:[],now:1};
const decision={approved:true,decisionHash:'a'.repeat(64)};
function fixture(t){const dir=mkdtempSync(join(tmpdir(),'fallback-runtime-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));return join(dir,'db');}
test('runtime reopens and reconciles original circuit despite changed backlog mapping',async t=>{
 const filename=fixture(t);let target='original',calls=0;
 const options={filename,authorize:()=>true,loadWork:()=>work,resolveTask:task=>({...task,itemId:task.id,runId:target}),circuit:{step:s=>{calls++;assert.equal(s.runId,'original');return {...s,state:'replay'};},get:s=>{assert.equal(s.runId,'original');return {...s,state:'closed',decision};}}};
 let runtime=openFallbackRuntime(options);
 try{assert.equal((await runtime.step(scope)).status,'reconciliation-required');}finally{runtime.close();}
 target='changed';runtime=openFallbackRuntime(options);
 try{assert.equal((await runtime.step(scope)).status,'reconciliation-required');assert.equal((await runtime.reconcile(scope)).status,'completed');assert.equal((await runtime.step(scope)).status,'no-accessible-work');assert.equal(calls,1);}finally{runtime.close();}
});
test('runtime denies access before reading backlog',async t=>{
 const runtime=openFallbackRuntime({filename:fixture(t),authorize:()=>false,loadWork:()=>assert.fail('backlog'),resolveTask:()=>assert.fail('resolve'),circuit:{step:()=>assert.fail('step'),get:()=>assert.fail('get')}});
 try{await assert.rejects(runtime.step(scope),/FORBIDDEN/);}finally{runtime.close();}
});
test('runtime requires a trusted resolver',t=>assert.throws(()=>openFallbackRuntime({filename:fixture(t),authorize:()=>true,loadWork:()=>work}),/INVALID_CONFIGURATION/));

test('runtime continuation after reopen uses durable original binding and does not repeat completed work',async t=>{
 const filename=fixture(t);let target='original',steps=0,resumes=0,state='replay',allowed=true;
 const options={filename,authorize:(s,a)=>a!=='circuit-dispatch'||allowed,loadWork:()=>work,resolveTask:task=>({...task,itemId:task.id,runId:target}),circuit:{step:s=>{steps++;assert.equal(s.runId,'original');return {...s,state};},get:s=>{assert.equal(s.runId,'original');return {...s,state,decision};},resume:s=>{assert.equal(s.runId,'original');resumes++;state='closed';}}};
 let runtime=openFallbackRuntime(options);try{assert.equal((await runtime.step(scope)).status,'reconciliation-required');}finally{runtime.close();}
 target='changed';allowed=false;runtime=openFallbackRuntime(options);
 try{await assert.rejects(runtime.continuePending(scope),/FORBIDDEN/);assert.equal(resumes,0);allowed=true;assert.equal((await runtime.continuePending(scope)).status,'completed');assert.equal((await runtime.continuePending(scope)).status,'nothing-pending');assert.equal(steps,1);assert.equal(resumes,1);}finally{runtime.close();}
});
