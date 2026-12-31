import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createFallbackScheduler} from '../src/core/maestro-fallback-scheduler.js';
test('authorization outage is journaled and another authorized project executes',async()=>{
 const entries=['a','b','c'].map(projectId=>({scope:{tenantId:'t',projectId,runId:'r'}}));
 const events=[],calls=[];
 const cycle=createFallbackScheduler({listScopes:()=>entries,authorize:scope=>{if(scope.projectId==='a')throw Error('provider offline');return scope.projectId==='b';},execute:({scope})=>{calls.push(scope.projectId);return {status:'completed'};},journal:event=>events.push(event)});
 assert.deepEqual(await cycle({now:100}),{status:'productive',checked:2});
 assert.deepEqual(calls,['b']);
 assert.deepEqual(events.map(e=>[e.scope.projectId,e.status]),[['a','execution-unavailable'],['b','completed']]);
});
