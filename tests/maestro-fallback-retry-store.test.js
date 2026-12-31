import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openFallbackRetryStore} from '../src/core/maestro-fallback-retry-store.js';
const scope={tenantId:'t',projectId:'p',runId:'r'};
function fixture(t){const dir=mkdtempSync(join(tmpdir(),'fallback-retry-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));return join(dir,'db');}
test('retry state survives reopening and accumulates across connections',t=>{
 const filename=fixture(t);let a=openFallbackRetryStore(filename);try{assert.equal(a.record({scope,action:'plan',status:'execution-unavailable',now:1}).retryAt,60001);}finally{a.close();}
 a=openFallbackRetryStore(filename);const b=openFallbackRetryStore(filename);try{assert.equal(a.read(scope).failures,1);assert.equal(b.record({scope,action:'plan',status:'failed',now:60001}).retryAt,180001);assert.equal(a.read(scope).failures,2);assert.equal(a.read({...scope,tenantId:'other'}),null);assert.throws(()=>a.record({scope,action:'plan',status:'failed',now:1}),/STALE_EVENT/);assert.equal(b.read(scope).failures,2);}finally{b.close();a.close();}
});
test('suspension persists and successful outcome resets counters',t=>{const filename=fixture(t);let db=openFallbackRetryStore(filename);try{db.record({scope,action:'plan',status:'failed',now:1});db.record({scope,action:'plan',status:'budget-exhausted',now:2});}finally{db.close();}db=openFallbackRetryStore(filename);try{assert.equal(db.read(scope).suspended,true);db.record({scope,action:'continue',status:'completed',now:3});assert.deepEqual(db.read(scope),{failures:0,retryAt:null,suspended:false,lastAt:3});}finally{db.close();}});
