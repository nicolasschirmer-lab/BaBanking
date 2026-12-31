import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createAnomalyMonitor} from '../src/core/maestro-anomaly-monitor.js';
const scope={tenantId:'t',projectId:'p'};
const entry=(id,status='open')=>({...scope,id,status});
test('monitor filters scope, closed entries and duplicate scopes; bounds actions',async()=>{
 const calls=[];
 const m=createAnomalyMonitor({listScopes:()=>[scope,scope,{tenantId:'other',projectId:'p'},null],authorize:s=>s.tenantId==='t',anomalies:{list:()=>[entry('closed','closed'),{...entry('foreign'),tenantId:'other'},entry('a'),entry('b'),entry('c')]},coordinator:{advance:async(s,id)=>{calls.push(id);if(id==='a')throw Error('secret');return {action:'reconcile'};}},maxActions:2});
 const r=await m.tick();
 assert.equal(r.limited,true);assert.deepEqual(calls,['a','b']);
 assert.equal(r.results[0].result.reason,'MONITOR_ACTION_FAILED');
 assert.equal(r.results[1].result.action,'reconcile');
 assert.equal(JSON.stringify(r).includes('secret'),false);
});
test('monitor prevents overlap and releases lock after failure',async()=>{
 let release,fail=false;
 const m=createAnomalyMonitor({listScopes:()=>{if(fail)throw Error('failure');return [scope]},authorize:()=>true,anomalies:{list:()=>[entry('a')]},coordinator:{advance:()=>new Promise(r=>{release=r})}});
 const first=m.tick();await Promise.resolve();
 assert.equal((await m.tick()).reason,'MONITOR_BUSY');
 release({action:'reconcile'});assert.equal((await first).action,'completed');
 fail=true;await assert.rejects(m.tick(),/failure/);
 fail=false;const next=m.tick();await Promise.resolve();release({action:'skip'});assert.equal((await next).action,'completed');
});
test('monitor fails closed without authorization and rejects invalid configuration',async()=>{
 const m=createAnomalyMonitor({listScopes:()=>[scope],anomalies:{list:()=>{throw Error('unexpected')}},coordinator:{}});
 assert.deepEqual((await m.tick()).results,[]);
 assert.throws(()=>createAnomalyMonitor({listScopes:()=>[],maxActions:0}),/INVALID_MONITOR/);
});
