import {test} from 'node:test';
import assert from 'node:assert/strict';
import {classifyRecovery} from '../src/core/maestro-recovery-triage.js';
const base={run:{state:'inflight',task:{key:'t/p/r/repair/1',claimVersion:2,projectRevision:3}},version:2,projectRevision:3};
const receipt={result:{taskKey:base.run.task.key},claimVersion:2};
for(const [name,input,expected] of [
 ['unknown outcome',base,'MANUAL_UNKNOWN_OUTCOME'],
 ['matching receipt',{...base,receipt},'RECONCILE_WITH_AUTHORIZATION'],
 ['wrong receipt',{...base,receipt:{...receipt,result:{taskKey:'other'}}},'MANUAL_RECEIPT_MISMATCH'],
 ['missing receipt payload',{...base,receipt:{claimVersion:2}},'MANUAL_RECEIPT_MISMATCH'],
 ['wrong receipt version',{...base,receipt:{...receipt,claimVersion:1}},'MANUAL_RECEIPT_MISMATCH'],
 ['stale version',{...base,version:3,receipt},'MANUAL_STALE_CLAIM'],
 ['stale revision',{...base,projectRevision:4,receipt},'MANUAL_STALE_CLAIM'],
 ['missing task',{...base,run:{state:'inflight'}},'INVALID'],
 ['missing input',undefined,'INVALID'],
 ['unknown state',{run:{state:'other'}},'INVALID'],
 ['terminal',{run:{state:'closed'}},'TERMINAL'],
 ['ready',{run:{state:'repair'}},'READY_FOR_AUTHORIZED_STEP']
])test(name,()=>assert.equal(classifyRecovery(input),expected));
