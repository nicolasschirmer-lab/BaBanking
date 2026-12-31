import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync} from 'node:crypto';
import {createTaskReceiptSigner,createTaskReceiptVerifier} from '../src/core/maestro-task-receipt-signature.js';
import {createSecuredCircuitBridge} from '../src/core/maestro-secured-circuit-bridge.js';
function keys(){const k=generateKeyPairSync('ed25519');return {privateKey:k.privateKey.export({type:'pkcs8',format:'pem'}),publicKey:k.publicKey.export({type:'spki',format:'pem'})}}
function fixture(){const k=keys();const scope={tenantId:'t',projectId:'p',runId:'r',taskKey:'t/p/r/repair/1',subjectId:'s',role:'architecte',phase:'repair'};const signer=createTaskReceiptSigner({role:'architecte',privateKey:k.privateKey});const verify=createTaskReceiptVerifier({publicKeys:{architecte:k.publicKey}});return {scope,signer,verify,receipt:signer({...scope,result:{taskKey:scope.taskKey,commit:'abc',counts:{passed:4,failed:0}}}),k}}
test('real task receipt signature validates',()=>{const f=fixture();assert.equal(f.verify(f.receipt,f.scope),true)});
test('nested result alteration rejected',()=>{const f=fixture();f.receipt.result.counts.failed=1;assert.equal(f.verify(f.receipt,f.scope),false)});
test('foreign run and role rejected',()=>{const f=fixture();assert.equal(f.verify(f.receipt,{...f.scope,runId:'other'}),false);assert.equal(f.verify(f.receipt,{...f.scope,role:'sentinelle'}),false)});
test('shared keys rejected',()=>{const f=fixture();assert.throws(()=>createTaskReceiptVerifier({publicKeys:{architecte:f.k.publicKey,sentinelle:f.k.publicKey}}),/INVALID_KEY/)});
test('canonical object order preserves signature',()=>{const f=fixture();f.receipt.result.counts={failed:0,passed:4};assert.equal(f.verify(f.receipt,f.scope),true)});
test('real signature through secured bridge',async()=>{const f=fixture();const transport={execute:async()=>f.receipt};const b=createSecuredCircuitBridge({transports:{architecte:transport,eclaireur:transport,sentinelle:transport},authorize:()=>true,profiles:{'task-ed25519-v1':f.verify},requiredProfile:'task-ed25519-v1'});assert.deepEqual(await b.repair({...f.scope,attempt:1}),f.receipt.result);f.receipt.result.commit='tampered';await assert.rejects(b.repair({...f.scope,attempt:1}),/INVALID_RECEIPT/)});

test('sparse array with compensating extra property rejected',()=>{const f=fixture();const a=Array(2);a[0]=1;a.extra=2;assert.throws(()=>f.signer({...f.receipt,result:{taskKey:f.scope.taskKey,a}}),/INVALID_RECEIPT/)});
test('hidden and accessor properties rejected',()=>{const f=fixture();for(const descriptor of [{value:1,enumerable:false},{get:()=>1,enumerable:true}]){const result={taskKey:f.scope.taskKey};Object.defineProperty(result,'extra',descriptor);assert.throws(()=>f.signer({...f.receipt,result}),/INVALID_RECEIPT/)}});
test('symbol properties rejected',()=>{const f=fixture();const result={taskKey:f.scope.taskKey,[Symbol('hidden')]:1};assert.throws(()=>f.signer({...f.receipt,result}),/INVALID_RECEIPT/)});

test('receipt serialization rejects excessive nesting',()=>{const f=fixture();let nested=null;for(let i=0;i<40;i++)nested={nested};assert.throws(()=>f.signer({...f.receipt,result:{taskKey:f.scope.taskKey,nested}}),/INVALID_RECEIPT/)});
test('receipt serialization rejects excessive array and node count',()=>{const f=fixture();for(const a of [Array(16385).fill(0),Array.from({length:9000},()=>({x:1}))])assert.throws(()=>f.signer({...f.receipt,result:{taskKey:f.scope.taskKey,a}}),/INVALID_RECEIPT/)});
test('receipt serialization rejects excessive text and encoded byte size',()=>{const f=fixture();for(const value of ['x'.repeat(262145),'é'.repeat(140000)])assert.throws(()=>f.signer({...f.receipt,result:{taskKey:f.scope.taskKey,value}}),/INVALID_RECEIPT/)});
test('bounded ordinary receipt remains verifiable',()=>{const f=fixture();const receipt=f.signer({...f.receipt,result:{taskKey:f.scope.taskKey,values:Array(1000).fill('ok')}});assert.equal(f.verify(receipt,f.scope),true)});

test('array accessors rejected without invocation',()=>{const f=fixture();let calls=0;const a=[1];Object.defineProperty(a,'0',{enumerable:true,get(){calls++;return 1}});assert.throws(()=>f.signer({...f.receipt,result:{taskKey:f.scope.taskKey,a}}),/INVALID_RECEIPT/);assert.equal(calls,0)});
test('array hidden extra properties and subclasses rejected',()=>{const f=fixture();const a=[1];Object.defineProperty(a,'extra',{value:2});class Exotic extends Array{};for(const value of [a,new Exotic(1),Object.assign([1],{[Symbol('extra')]:2})])assert.throws(()=>f.signer({...f.receipt,result:{taskKey:f.scope.taskKey,value}}),/INVALID_RECEIPT/)});

test('envelope accessor rejected without invocation',()=>{const f=fixture();let calls=0;const r={...f.receipt};Object.defineProperty(r,'role',{enumerable:true,get(){calls++;return 'architecte'}});assert.throws(()=>f.signer(r),/INVALID_RECEIPT/);assert.equal(f.verify(r,f.scope),false);assert.equal(calls,0)});
test('hidden and symbolic envelope fields rejected',()=>{const f=fixture();for(const r of [Object.defineProperty({...f.receipt},'hidden',{value:1}),{...f.receipt,[Symbol('extra')]:1}]){assert.throws(()=>f.signer(r),/INVALID_RECEIPT/);assert.equal(f.verify(r,f.scope),false)}});
test('result task key accessor rejected without invocation',()=>{const f=fixture();let calls=0;const result={};Object.defineProperty(result,'taskKey',{enumerable:true,get(){calls++;return f.scope.taskKey}});const r={...f.receipt,result};assert.throws(()=>f.signer(r),/INVALID_RECEIPT/);assert.equal(f.verify(r,f.scope),false);assert.equal(calls,0)});
