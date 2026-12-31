import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readMaestro} from '../.test-build/maestro-transport.js';
const scope={tenantId:'tenant',projectId:'p & x'};
test('encodes scope and uses secure fetch options',async t=>{
 t.mock.method(globalThis,'fetch',async(url,options)=>{
 assert.equal(url,'/api/maestro/recovery?projectId=p+%26+x&runId=r%2F1');
 assert.equal(options.headers.Authorization,'Bearer token');
 assert.equal(options.cache,'no-store');assert.equal(options.redirect,'error');
 return {ok:true,json:async()=>({ok:true})};
 });
 assert.deepEqual(await readMaestro('recovery',scope,'token',undefined,'r/1'),{ok:true});
});
for(const status of [401,403,503])test('HTTP '+status,async t=>{
 t.mock.method(globalThis,'fetch',async()=>({status,ok:false}));
 await assert.rejects(readMaestro('dashboard',scope,'token'),{message:status===503?'UNAVAILABLE':'FORBIDDEN'});
});
test('invalid request never fetches',async t=>{
 const mock=t.mock.method(globalThis,'fetch',async()=>{throw Error('unexpected');});
 await assert.rejects(readMaestro('anomalies',scope,''),{message:'INVALID_REQUEST'});
 await assert.rejects(readMaestro('recovery',scope,'token'),{message:'INVALID_REQUEST'});
 assert.equal(mock.mock.callCount(),0);
});
test('aborted before fetch',async t=>{
 const mock=t.mock.method(globalThis,'fetch',async()=>{throw Error('unexpected');});
 const c=new AbortController();c.abort();
 await assert.rejects(readMaestro('dashboard',scope,'token',c.signal),{name:'AbortError'});
 assert.equal(mock.mock.callCount(),0);
});
test('abort during response decoding',async t=>{
 const c=new AbortController();
 t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>{c.abort();return {};}}));
 await assert.rejects(readMaestro('anomalies',scope,'token',c.signal),{name:'AbortError'});
});
test('network failure propagates',async t=>{
 t.mock.method(globalThis,'fetch',async()=>{throw Error('network');});
 await assert.rejects(readMaestro('dashboard',scope,'token'),{message:'network'});
});
