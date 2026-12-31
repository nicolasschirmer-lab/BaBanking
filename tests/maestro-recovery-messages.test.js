import {test} from 'node:test';
import assert from 'node:assert/strict';
import {recoveryMessage} from '../src/core/maestro-recovery-messages.js';
test('all recovery statuses have distinct actionable French guidance',()=>{
 const statuses=['TERMINAL','READY_FOR_AUTHORIZED_STEP','RECONCILE_WITH_AUTHORIZATION','MANUAL_UNKNOWN_OUTCOME','MANUAL_STALE_CLAIM','MANUAL_RECEIPT_MISMATCH','INVALID'];
 const messages=statuses.map(recoveryMessage);
 assert.equal(new Set(messages.map(m=>m.title)).size,statuses.length);
 assert.ok(messages.every(m=>m.action.length>10&&Object.isFrozen(m)));
});
test('unknown outcome and mismatched receipt explicitly prohibit redispatch',()=>{
 for(const status of ['MANUAL_UNKNOWN_OUTCOME','MANUAL_RECEIPT_MISMATCH'])assert.match(recoveryMessage(status).action,/Ne relancez pas/);
});
test('unknown and inherited keys fall back to unavailable diagnostic',()=>{
 for(const status of [undefined,null,'__proto__','constructor','other'])assert.deepEqual(recoveryMessage(status),recoveryMessage('INVALID'));
});
