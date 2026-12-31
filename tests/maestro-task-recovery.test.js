import {test} from 'node:test';
import assert from 'node:assert/strict';
import {planTaskRecovery} from '../src/core/maestro-task-recovery.js';
test('never blindly repeats uncertain tasks',()=>{
 const tasks=[{key:'a',state:'pending'},{key:'b',state:'running'},{key:'c',state:'completed',receipt:'proof'},{key:'d',state:'reconcile'}];
 assert.deepEqual(planTaskRecovery(tasks).map(x=>x.action),['claim','reconcile','skip','reconcile']);
 assert.throws(()=>planTaskRecovery([{key:'a',state:'completed'}]),/MISSING_RECEIPT/);
 assert.throws(()=>planTaskRecovery([tasks[0],tasks[0]]),/INVALID_TASK/);
 assert.throws(()=>planTaskRecovery([{key:'a',state:'unknown'}]),/INVALID_TASK/);
});
