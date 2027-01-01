import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDispatcher} from '../src/core/maestro-dispatch.js';
const scope={tenantId:'t',projectId:'p',runId:'r',key:'k',agent:'architecte'};
function fixture({state='pending',transport=true,permission=true,pin=false,sha=null,claim='claimed',stale=false}={}){
 let task={...scope,state,version:0},calls=0,checks=0;
 const dispatcher=createDispatcher({store:{read:()=>task,expectedCommit:()=>sha},manager:{advance:()=>{if(!stale)task={...task,state:'running',version:1};return {action:claim};}},authorize:()=>typeof permission==='function'?permission(++checks):permission,transports:transport?{architecte:{requiresExpectedCommit:pin,submit:()=>{calls++;}}}:{ }});
 return {dispatcher,calls:()=>calls};
}
test('dispatch guards reject invalid scope, unavailable transport and missing authorization or commit',async()=>{
 const f=fixture();await assert.rejects(f.dispatcher.dispatch({...scope,key:'other'}),/INVALID_SCOPE/);
 for(const [options,reason] of [[{state:'completed'},'NOT_PENDING'],[{transport:false},'TRANSPORT_UNAVAILABLE'],[{permission:false},'FORBIDDEN'],[{pin:true},'MISSING_EXPECTED_COMMIT'],[{stale:true},'CLAIM_NOT_CURRENT'],[{permission:n=>n===1},'PERMISSION_CHANGED']]){
  const x=fixture(options);assert.equal((await x.dispatcher.dispatch(scope)).reason,reason);assert.equal(x.calls(),0);
 }
});
test('dispatch submits once with valid pinned commit and preserves non-claim decision',async()=>{
 const x=fixture({pin:true,sha:'a'.repeat(40)});
 assert.equal((await x.dispatcher.dispatch(scope)).reason,'SUBMISSION_ATTEMPTED');
 await x.dispatcher.dispatch(scope);assert.equal(x.calls(),1);
 const y=fixture({claim:'block'});assert.equal((await y.dispatcher.dispatch(scope)).action,'block');assert.equal(y.calls(),0);
});
