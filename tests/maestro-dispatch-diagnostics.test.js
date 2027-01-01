import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDispatcher} from '../src/core/maestro-dispatch.js';
test('uncertain dispatch reports safe diagnostic without retry',async()=>{
 const s={tenantId:'t',projectId:'p',runId:'r',key:'k',agent:'architecte'};
 let task={...s,state:'pending',version:0},calls=0;const diagnostics=[];
 const d=createDispatcher({store:{read:()=>task},manager:{advance:()=>{task={...task,state:'running',version:1};return {action:'claimed'};}},authorize:()=>true,transports:{architecte:{submit:()=>{calls++;throw Error('secret fixture');}}},onDiagnostic:x=>{diagnostics.push(x);throw Error('sink unavailable');}});
 assert.deepEqual(await d.dispatch(s),{action:'reconcile',reason:'SUBMISSION_UNCERTAIN'});
 assert.equal(diagnostics[0].code,'UNCLASSIFIED_ERROR');assert.equal(diagnostics[0].automaticRetry,false);
 assert.equal(JSON.stringify(diagnostics).includes('secret fixture'),false);
 await d.dispatch(s);assert.equal(calls,1);
});
