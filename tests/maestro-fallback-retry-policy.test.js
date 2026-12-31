import {test} from 'node:test';
import assert from 'node:assert/strict';
import {nextFallbackRetry} from '../src/core/maestro-fallback-retry-policy.js';
test('retry delay grows exponentially and is capped',()=>{let previousFailures=0;for(const minutes of [1,2,4,8,16,32,60,60]){const r=nextFallbackRetry({status:'execution-unavailable',previousFailures,now:100});assert.equal(r.retryAt,100+minutes*60000);previousFailures=r.failures;}});
test('successful work and empty reconciliation reset retry state',()=>{for(const status of ['completed','nothing-pending'])assert.deepEqual(nextFallbackRetry({status,previousFailures:9,now:100}),{failures:0,retryAt:null});});
test('exhausted budget suspends retry',()=>assert.deepEqual(nextFallbackRetry({status:'budget-exhausted',previousFailures:5,now:100}),{failures:5,retryAt:null,suspended:true}));
test('invalid inputs and timestamp overflow fail closed',()=>{for(const extra of [{now:-1},{now:Number.MAX_SAFE_INTEGER},{previousFailures:-1},{baseMs:0},{maxMs:1},{status:'unknown'}])assert.throws(()=>nextFallbackRetry({status:'failed',now:100,...extra}),/INVALID_RETRY/);});
