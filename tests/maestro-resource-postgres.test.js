import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createPostgresResourceLeases} from '../src/core/maestro-resource-postgres.js';
const req={workId:'a',agentId:'x',environmentId:'dev',ttlMs:1000};
function fixture(token='42',released=true){
 if(arguments.length>0 && arguments[0]===undefined) token=undefined;
 const calls=[];
 const scheduler={query:async(sql,args)=>{calls.push(['scheduler',sql,args]);return {rows:[{token}]};}};
 const controller={query:async(sql,args)=>{calls.push(['controller',sql,args]);return {rows:[{released}]};}};
 return {calls,scheduler,controller,store:createPostgresResourceLeases({scheduler,controller})};
}
test('acquire and release use separate clients and bound parameters',async()=>{const {store,calls}=fixture();assert.deepEqual(await store.acquire(req),{status:'acquired',lease:{token:'42',workId:'a',agentId:'x',environmentId:'dev'}});assert.equal(await store.release('42','a',{workerStopped:true}),true);assert.deepEqual(calls.map(c=>[c[0],c[2]]),[['scheduler',['a','x','dev',1000]],['controller',['42','a',true]]]);});
test('busy and unconfirmed stop',async()=>{const {store,calls}=fixture(null);assert.deepEqual(await store.acquire(req),{status:'busy'});assert.equal(await store.release('42','a'),false);assert.equal(calls.length,1);});
test('reject malformed tokens and invalid requests',async()=>{for(const token of [42,'0','9223372036854775808',undefined])await assert.rejects(fixture(token).store.acquire(req));await assert.rejects(fixture().store.acquire({...req,ttlMs:0}),TypeError);await assert.rejects(fixture().store.release('bad','a'),TypeError);});
test('database failure propagates without fallback',async()=>{const {scheduler,controller}=fixture();scheduler.query=async()=>{throw new Error('offline');};await assert.rejects(createPostgresResourceLeases({scheduler,controller}).acquire(req),/offline/);assert.throws(()=>createPostgresResourceLeases({scheduler,controller:scheduler}),TypeError);});
test('malformed release response is rejected',async()=>{await assert.rejects(fixture('42','true').store.release('42','a',{workerStopped:true}));});
