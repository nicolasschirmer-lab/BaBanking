import test from 'node:test';
import assert from 'node:assert/strict';
import {retryDecision} from '../src/core/maestro-retry.js';
const decide=(patch={})=>retryDecision({code:'TIMEOUT',attempt:1,idempotent:true,...patch});
test('bounded exponential backoff and server delay',()=>{assert.equal(decide().delayMs,1000);assert.equal(decide({attempt:3}).delayMs,4000);assert.equal(decide({retryAfterMs:5000}).delayMs,5000);assert.equal(decide({attempt:10,maxAttempts:20}).delayMs,60000);});
test('permanent and unknown failures block',()=>{for(const code of ['AUTH_DENIED','VALIDATION_FAILED','UNKNOWN'])assert.equal(decide({code}).action,'block');});
test('unsafe replay, exhausted attempts and excessive wait block',()=>{assert.equal(decide({idempotent:false}).reason,'UNSAFE_REPLAY');assert.equal(decide({attempt:4}).reason,'ATTEMPTS_EXHAUSTED');assert.equal(decide({retryAfterMs:60001}).reason,'RETRY_WINDOW_EXCEEDED');});
test('invalid inputs rejected',()=>{for(const patch of [{attempt:0},{maxAttempts:21},{retryAfterMs:-1},{baseDelayMs:0},{idempotent:'true'}])assert.throws(()=>decide(patch));});
