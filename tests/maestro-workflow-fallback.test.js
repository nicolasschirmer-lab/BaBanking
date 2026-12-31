import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createWorkflow} from '../src/core/maestro-workflow.js';
function setup(){const w=createWorkflow({projectId:'p',runId:'r',registry:{can:()=>true},maxRepairs:0});const e={projectId:'p',runId:'r',evidence:'proof'};w.transition({...e,eventId:'1',actor:'maestro',event:'start'});w.transition({...e,eventId:'2',actor:'eclaireur',event:'fail'});return w;}
const input={actor:'maestro',eventId:'3',evidence:'blocked dependency',items:[{id:'audit',authorized:true,ready:true,dependencies:[]}],blockers:[],now:1};
test('blocked workflow records alternative without changing state',()=>{const w=setup();assert.equal(w.planFallback(input).id,'audit');assert.equal(w.snapshot().state,'blocked');assert.equal(w.snapshot().history.at(-1).decision.id,'audit');});
test('fallback rejects duplicate event and unauthorized actor',()=>{const w=setup();assert.throws(()=>w.planFallback({...input,actor:'architecte'}));w.planFallback(input);assert.throws(()=>w.planFallback(input));});
