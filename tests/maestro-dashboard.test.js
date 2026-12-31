import test from 'node:test';
import assert from 'node:assert/strict';
import {buildDashboard} from '../src/core/maestro-dashboard.js';
const context={tenantId:'t',projectId:'p',runs:[],agents:[]};
const run={tenantId:'t',projectId:'p',runId:'r',state:'qualified'};
test('empty scope has no qualification rate',()=>{const d=buildDashboard(context);assert.equal(d.totalRuns,0);assert.equal(d.qualificationRate,null);});
test('counts and active runs',()=>{const d=buildDashboard({...context,runs:[run,{...run,runId:'r2',state:'testing'}]});assert.equal(d.qualificationRate,.5);assert.equal(d.activeRuns,1);assert.equal(d.counts.qualified,1);});
test('reject cross scope, duplicate and invalid states',()=>{for(const runs of [[{...run,tenantId:'other'}],[{...run,projectId:'other'}],[run,run],[{...run,state:'unknown'}]])assert.throws(()=>buildDashboard({...context,runs}));});
test('agent projection excludes private fields and rejects duplicates',()=>{const a={id:'a',name:'Agent',available:true,secret:'private'};assert.equal(buildDashboard({...context,agents:[a]}).agents[0].secret,undefined);assert.throws(()=>buildDashboard({...context,agents:[a,a]}));});
