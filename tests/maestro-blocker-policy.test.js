import {test} from 'node:test';
import assert from 'node:assert/strict';
import {selectNextWork} from '../src/core/maestro-blocker-policy.js';
const item=(id,dependencies=[],extra={})=>({id,dependencies,authorized:true,ready:true,priority:1,...extra});
const run=(extra={})=>selectNextWork({items:[item('angular',['node']),item('audit')],blockers:[{id:'node',retryAt:20}],now:10,...extra});
test('blocked Angular selects independent audit',()=>assert.deepEqual(run(),{status:'selected',id:'audit'}));
test('alternative project selected after attempt',()=>assert.equal(run({items:[item('audit'),item('copro')],attempted:['audit']}).id,'copro'));
test('unauthorized work never selected',()=>assert.equal(run({items:[item('secret',[],{authorized:false})]}).status,'no-accessible-work'));
test('no work returns retry date',()=>assert.deepEqual(run({attempted:['audit']}),{status:'no-accessible-work',retryAt:20}));
test('resolved blocker allows resumption',()=>assert.equal(run({blockers:[{id:'node',resolved:true}]}).id,'angular'));
test('attempt budget stops loop',()=>assert.equal(run({attempted:['audit'],maxAttempts:1}).status,'budget-exhausted'));
test('duplicate blockers do not prevent unrelated work',()=>assert.equal(run({blockers:[{id:'node'},{id:'node'}]}).id,'audit'));

test('directly blocked work is excluded even when marked ready',()=>{const items=[{id:'blocked',authorized:true,ready:true,priority:1,dependencies:[]},{id:'alternative',authorized:true,ready:true,priority:2,dependencies:[]}];assert.deepEqual(selectNextWork({items,blockers:[{id:'blocked',resolved:false}],now:1}),{status:'selected',id:'alternative'});});
