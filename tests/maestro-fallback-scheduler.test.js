import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createFallbackScheduler} from '../src/core/maestro-fallback-scheduler.js';
const entry=(projectId,extra={})=>({scope:{tenantId:'t',projectId,runId:'r'},...extra});
test('blocked project switches to productive alternative and journals outcomes',async()=>{
 const events=[],calls=[];
 const cycle=createFallbackScheduler({listScopes:()=>[entry('a'),entry('b'),entry('c')],authorize:()=>true,execute:({scope})=>{calls.push(scope.projectId);if(scope.projectId==='a')throw Error('unavailable');return {status:'completed'};},journal:e=>events.push(e)});
 assert.deepEqual(await cycle({now:1}),{status:'productive',checked:2});assert.deepEqual(calls,['a','b']);assert.deepEqual(events.map(e=>e.status),['execution-unavailable','completed']);
});
test('denied, deferred and duplicate scopes never execute',async()=>{
 const calls=[];const cycle=createFallbackScheduler({listScopes:()=>[entry('a'),entry('b',{retryAt:10}),entry('c'),entry('c')],authorize:s=>s.projectId!=='a',execute:({scope})=>{calls.push(scope.projectId);return {status:'no-accessible-work'};},journal:()=>{}});
 assert.deepEqual(await cycle({now:1}),{status:'cycle-exhausted',checked:3});assert.deepEqual(calls,['c']);
});
test('cycle budget limits work and pending uses continuation',async()=>{
 const actions=[];const cycle=createFallbackScheduler({maxScopes:1,listScopes:()=>[entry('a',{pending:true}),entry('b')],authorize:()=>true,execute:({action})=>{actions.push(action);return {status:'reconciliation-required'};},journal:()=>{}});
 assert.deepEqual(await cycle({now:1}),{status:'cycle-exhausted',checked:1});assert.deepEqual(actions,['continue']);
});
test('concurrent cycle is rejected until current cycle finishes',async()=>{
 let release;const gate=new Promise(r=>release=r);const cycle=createFallbackScheduler({listScopes:async()=>{await gate;return [];},authorize:()=>true,execute:()=>assert.fail(),journal:()=>{}});
 const first=cycle({now:1});try{assert.deepEqual(await cycle({now:1}),{status:'busy'});}finally{release();}assert.equal((await first).status,'cycle-exhausted');assert.equal((await cycle({now:2})).status,'cycle-exhausted');
});
