import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDispatcher} from '../src/core/maestro-dispatch.js';
test('uncertain submission remains claimed and cannot be blindly repeated',async()=>{
 const scope={tenantId:'t',projectId:'p',runId:'r',key:'k'};
 let task={...scope,agent:'architecte',state:'pending',version:0},calls=0;
 const dispatcher=createDispatcher({store:{read:async()=>({...task})},manager:{advance:async()=>{task={...task,state:'running',version:1};return {action:'claimed'};}},authorize:async()=>true,transports:{architecte:{submit:async request=>{calls++;assert.equal(task.state,'running');assert.equal(request.idempotencyKey,JSON.stringify(['t','p','r','k']));throw Error('timeout');}}}});
 assert.equal((await dispatcher.dispatch(scope)).reason,'SUBMISSION_UNCERTAIN');
 assert.equal((await dispatcher.dispatch(scope)).reason,'NOT_PENDING');
 assert.equal(calls,1);
});
