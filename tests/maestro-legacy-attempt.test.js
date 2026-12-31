import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createTaskManager} from '../src/core/maestro-task-manager.js';
test('legacy running and reconciling tasks without attempt identity remain blocked',async()=>{
 const s={tenantId:'t',projectId:'p',runId:'r',key:'k',agent:'architecte'};
 for(const state of ['running','reconcile']){
 const store={read:()=>({...s,state,version:1}),currentAttempt:()=>null,claim:()=>assert.fail('no claim'),record:()=>assert.fail('no evidence mutation')};
 const adapter={lookup:()=>assert.fail('no lookup'),verify:()=>assert.fail('no verification')};
 const manager=createTaskManager({store,adapters:{architecte:adapter},authorize:()=>true});
 assert.deepEqual(await manager.advance(s),{action:'block',reason:'LEGACY_ATTEMPT_UNVERIFIED'});
 }
});
