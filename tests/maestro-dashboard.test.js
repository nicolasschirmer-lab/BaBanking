import test from 'node:test';
import assert from 'node:assert/strict';
import {buildDashboard} from '../src/core/maestro-dashboard.js';
const context={tenantId:'t',projectId:'p',runs:[],agents:[]};
const run={tenantId:'t',projectId:'p',runId:'r',state:'qualified'};
test('empty scope has no qualification rate',()=>{const d=buildDashboard(context);assert.equal(d.totalRuns,0);assert.equal(d.qualificationRate,null);});
test('counts and active runs',()=>{const d=buildDashboard({...context,runs:[run,{...run,runId:'r2',state:'testing'}]});assert.equal(d.qualificationRate,.5);assert.equal(d.activeRuns,1);assert.equal(d.counts.qualified,1);});
test('reject cross scope, duplicate and invalid states',()=>{for(const runs of [[{...run,tenantId:'other'}],[{...run,projectId:'other'}],[run,run],[{...run,state:'unknown'}]])assert.throws(()=>buildDashboard({...context,runs}));});
test('agent projection excludes private fields and rejects duplicates',()=>{const a={id:'a',name:'Agent',available:true,secret:'private'};assert.equal(buildDashboard({...context,agents:[a]}).agents[0].secret,undefined);assert.throws(()=>buildDashboard({...context,agents:[a,a]}));});

import {buildTaskDashboard} from '../src/core/maestro-dashboard.js';
const task={tenantId:'t',projectId:'p',runId:'r',key:'k',agent:'sentinelle',state:'completed',quality:'GO',receipt:'github:fixture',expectedCommit:'a'.repeat(40)};
test('task dashboard distinguishes verdicts and strips private fields',()=>{
 const d=buildTaskDashboard({...context,tasks:[{...task,secret:'private'},{...task,key:'k2',quality:'NO_GO'},{...task,key:'k3',state:'running'}]});
 assert.deepEqual(d.counts,{GO:1,NO_GO:1,UNDETERMINED:1});assert.equal(d.tasks[0].secret,undefined);
});
test('task dashboard never infers GO without evidence',()=>{
 for(const t of [{...task,receipt:null},{...task,expectedCommit:'bad'},{...task,quality:undefined}]){
 assert.equal(buildTaskDashboard({...context,tasks:[t]}).tasks[0].quality,'UNDETERMINED');
 }
});
test('task dashboard rejects duplicate and cross scope tasks',()=>{
 for(const tasks of [[task,task],[{...task,tenantId:'other'}],[{...task,projectId:'other'}],[{...task,state:'bad'}]])assert.throws(()=>buildTaskDashboard({...context,tasks}));
});
