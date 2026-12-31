import test from 'node:test';
import assert from 'node:assert/strict';
import {createCircuitAgentBridge} from '../src/core/maestro-circuit-agent-bridge.js';
const task={tenantId:'t',projectId:'p',runId:'r',subjectId:'actor',attempt:1,taskKey:'t/p/r/repair/1'};
function fixture({authorize=()=>true,verifyReceipt=()=>true,alter=x=>x}={}){
 let calls=0;
 const execute=async t=>{calls++;return alter({...t,role:'architecte',phase:'repair',result:{taskKey:t.taskKey,commit:'candidate'}})};
 const bridge=createCircuitAgentBridge({transports:{architecte:{execute},eclaireur:{execute},sentinelle:{execute}},authorize,verifyReceipt});
 return {bridge,calls:()=>calls};
}
test('bridge returns verified scoped result',async()=>{const f=fixture();assert.deepEqual(await f.bridge.repair(task),{taskKey:task.taskKey,commit:'candidate'});assert.equal(f.calls(),1)});
test('bridge refuses invalid task before dispatch',async()=>{const f=fixture();await assert.rejects(f.bridge.repair({...task,taskKey:'foreign'}),/INVALID_TASK/);assert.equal(f.calls(),0)});
test('bridge refuses denied authorization before dispatch',async()=>{const f=fixture({authorize:()=>false});await assert.rejects(f.bridge.repair(task),/FORBIDDEN/);assert.equal(f.calls(),0)});
test('bridge refuses foreign receipt',async()=>{const f=fixture({alter:x=>({...x,tenantId:'other'})});await assert.rejects(f.bridge.repair(task),/RECEIPT_SCOPE_MISMATCH/)});
test('bridge refuses invalid signature',async()=>{const f=fixture({verifyReceipt:()=>false});await assert.rejects(f.bridge.repair(task),/INVALID_RECEIPT/)});
test('bridge refuses revoked authorization after dispatch',async()=>{let n=0;const f=fixture({authorize:()=>++n===1});await assert.rejects(f.bridge.repair(task),/AUTHORIZATION_CHANGED/);assert.equal(f.calls(),1)});
