import test from 'node:test';
import assert from 'node:assert/strict';
import {createFrottementLedger as create} from '../src/core/frottement-ledger.js';
const input={invoiceExists:true,allocatedPayment:998,currency:'EUR',paymentCurrency:'EUR',paymentType:'final',threshold:5,inclusive:true,blockingDispute:false,authorized:true};
test('Eligibility alone leaves residual',()=>{const l=create(100000);assert.equal(l.apply('a',input).balanceCents,200);});
test('Approved adjustment and reversal',()=>{const l=create(100000);assert.equal(l.apply('a',input,true).balanceCents,0);assert.equal(l.cancel('a').balanceCents,100000);assert.equal(l.cancel('a').replay,true);});
test('Replay cannot double apply; conflict rejected',()=>{const l=create(100000);l.apply('a',input);assert.equal(l.apply('a',input).replay,true);assert.throws(()=>l.apply('a',{...input,allocatedPayment:999}));assert.equal(l.snapshot().balanceCents,200);});
test('Unknown invoice does not mutate',()=>{const l=create(100000);assert.equal(l.apply('a',{...input,invoiceExists:false}).applied,false);assert.equal(l.snapshot().balanceCents,100000);});
test('Out of order reversal rejected',()=>{const l=create(100000);l.apply('a',{...input,allocatedPayment:500});l.apply('b',{...input,allocatedPayment:100});assert.throws(()=>l.cancel('a'));assert.equal(l.snapshot().balanceCents,40000);});
