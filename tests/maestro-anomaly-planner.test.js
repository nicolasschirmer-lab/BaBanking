import {test} from 'node:test';
import assert from 'node:assert/strict';
import {planAnomalyAction} from '../src/core/maestro-anomaly-planner.js';
const entry={tenantId:'t',projectId:'p',id:'a',version:0,lifecycle:[]};
test('planner routes each lifecycle stage to the responsible independent agent',()=>{
 for(const [status,agent,operation] of [['open','architecte','diagnose'],['diagnosing','architecte','repair'],['retesting','eclaireur','retest'],['qualifying','sentinelle','qualify'],['qualified','maestro','close']]){
 const p=planAnomalyAction({...entry,status});assert.equal(p.agent,agent);assert.equal(p.operation,operation);assert.equal(p.requiresAuthorization,true);assert.equal(p.requiresEvidence,true);
 }
 assert.equal(planAnomalyAction({...entry,status:'closed'}).action,'skip');
});
test('planner bounds repair loops and separates action identities',()=>{
 const e={...entry,status:'diagnosing',lifecycle:[{action:'repair'},{action:'repair'},{action:'repair'}]};
 assert.equal(planAnomalyAction(e).reason,'REPAIR_LIMIT_REACHED');
 assert.equal(planAnomalyAction(e,{maxRepairs:4}).operation,'repair');
 const base={...entry,status:'open'};
 const key=x=>planAnomalyAction(x).idempotencyKey;
 assert.equal(key(base),key({...base}));
 for(const change of [{tenantId:'other'},{projectId:'other'},{id:'other'},{version:1},{status:'diagnosing'}])assert.notEqual(key(base),key({...base,...change}));
 assert.throws(()=>planAnomalyAction({...base,version:-1}),/INVALID_ANOMALY_PLAN/);
 assert.throws(()=>planAnomalyAction({...base,status:'unknown'}),/INVALID_ANOMALY_STATUS/);
 assert.throws(()=>planAnomalyAction(base,{maxRepairs:0}),/INVALID_ANOMALY_PLAN/);
});
