import test from 'node:test';
import assert from 'node:assert/strict';
import {createSecuredCircuitBridge} from '../src/core/maestro-secured-circuit-bridge.js';
const task={tenantId:'t',projectId:'p',runId:'r',subjectId:'s',attempt:1,taskKey:'t/p/r/repair/1'};
function fixture(change={},verify=()=>true,authorize=()=>true){
 const receipt={tenantId:'t',projectId:'p',runId:'r',subjectId:'s',taskKey:task.taskKey,role:'architecte',phase:'repair',profile:'task-v1',signature:'mock',result:{taskKey:task.taskKey},...change};
 const transport={execute:async()=>receipt};
 return createSecuredCircuitBridge({transports:{architecte:transport,eclaireur:transport,sentinelle:transport},authorize,profiles:{'task-v1':verify,'legacy-v1':()=>true},requiredProfile:'task-v1'});
}
test('secured bridge accepts exact receipt with approved verifier',async()=>assert.deepEqual(await fixture().repair(task),{taskKey:task.taskKey}));
test('secured bridge refuses downgrade',async()=>assert.rejects(fixture({profile:'legacy-v1'}).repair(task),/INVALID_RECEIPT/));
test('secured bridge refuses failed signature verification',async()=>assert.rejects(fixture({},()=>false).repair(task),/INVALID_RECEIPT/));
test('secured bridge refuses foreign scope before verifier',async()=>assert.rejects(fixture({tenantId:'other'},()=>{throw Error('unexpected')}).repair(task),/RECEIPT_SCOPE_MISMATCH/));
test('secured bridge refuses revoked authorization',async()=>{let calls=0;await assert.rejects(fixture({},()=>true,()=>++calls===1).repair(task),/AUTHORIZATION_CHANGED/)});
test('secured bridge refuses missing signature field',async()=>{const transport={execute:async()=>({tenantId:'t',projectId:'p',runId:'r',subjectId:'s',taskKey:task.taskKey,role:'architecte',phase:'repair',profile:'task-v1',result:{taskKey:task.taskKey}})};const b=createSecuredCircuitBridge({transports:{architecte:transport,eclaireur:transport,sentinelle:transport},authorize:()=>true,profiles:{'task-v1':()=>true},requiredProfile:'task-v1'});await assert.rejects(b.repair(task),/INVALID_RECEIPT/)});
