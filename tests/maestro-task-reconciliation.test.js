import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reconcileTask} from '../src/core/maestro-task-reconciliation.js';
test('reconciliation requires scoped verified evidence',async()=>{
 const task={key:'k',projectId:'p',runId:'r',state:'running'};
 const evidence={key:'k',projectId:'p',runId:'r',receipt:'proof',outcome:'completed'};
 const run=(e,verified=true)=>reconcileTask({task,lookup:async()=>e,verify:async()=>verified});
 assert.equal((await run(evidence)).action,'confirm');
 assert.equal((await run({...evidence,outcome:'not_executed',final:true})).action,'request_retry');
 assert.equal((await run({...evidence,outcome:'not_executed'})).action,'block');
 assert.equal((await run({...evidence,projectId:'other'})).action,'block');
 assert.equal((await run(evidence,false)).action,'block');
 assert.equal((await run(null)).action,'block');
 assert.equal((await reconcileTask({task,lookup:async()=>{throw Error('offline')},verify:async()=>true})).action,'block');
});
