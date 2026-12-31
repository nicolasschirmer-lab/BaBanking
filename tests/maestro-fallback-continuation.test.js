import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createFallbackContinuation} from '../src/core/maestro-fallback-continuation.js';
import {encodeFallbackBinding} from '../src/core/maestro-fallback-binding.js';
const scope={tenantId:'t',projectId:'p',runId:'r'},task={...scope,id:'a'},target={tenantId:'t',projectId:'p',runId:'c'};
function fixture({state='active',deny='',foreign=false,empty=false}={}){
 let resumes=0,reconciles=0;
 const record={...scope,id:'a',status:'reserved',evidence:encodeFallbackBinding(task,{...target,itemId:'a'})};
 const continuation=createFallbackContinuation({store:{list:()=>empty?[]:[record]},circuit:{get:()=>({...target,tenantId:foreign?'other':'t',state}),resume:s=>{assert.deepEqual(s,target);resumes++;}},authorize:async(s,a)=>a!==deny,reconcile:s=>{assert.deepEqual(s,scope);reconciles++;return {status:'completed'};}});
 return {continuation,counts:()=>[resumes,reconciles]};
}
test('continuation resumes original bound circuit and reconciles',async()=>{const f=fixture();assert.equal((await f.continuation(scope)).status,'completed');assert.deepEqual(f.counts(),[1,1]);});
test('closed circuit is reconciled without redispatch',async()=>{const f=fixture({state:'closed'});await f.continuation(scope);assert.deepEqual(f.counts(),[0,1]);});
test('revoked execution grant prevents active continuation',async()=>{const f=fixture({deny:'circuit-dispatch'});await assert.rejects(f.continuation(scope),/FORBIDDEN/);assert.deepEqual(f.counts(),[0,0]);});
test('foreign circuit cannot be resumed',async()=>{const f=fixture({foreign:true});assert.equal((await f.continuation(scope)).status,'reconciliation-required');assert.deepEqual(f.counts(),[0,0]);});
test('no pending reservation means no execution',async()=>{const f=fixture({empty:true});assert.equal((await f.continuation(scope)).status,'nothing-pending');assert.deepEqual(f.counts(),[0,0]);});
