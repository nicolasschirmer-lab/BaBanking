import test from 'node:test';
import assert from 'node:assert/strict';
import {createQueuedFrottementLedger as create} from '../src/core/frottement-queue.js';
const input={invoiceExists:true,allocatedPayment:998,currency:'EUR',paymentCurrency:'EUR',paymentType:'final',threshold:5,inclusive:true,blockingDispute:false,authorized:true};
test('Concurrent identical submissions apply once',async()=>{const l=create(100000);const r=await Promise.all([l.apply('a',input,true),l.apply('a',input,true)]);assert.equal(r.filter(x=>x.replay===true).length,1);const s=await l.snapshot();assert.equal(s.balanceCents,0);assert.equal(s.audit.length,1);});
test('Conflicting replay rejects without poisoning queue',async()=>{const l=create(100000);const r=await Promise.allSettled([l.apply('a',input),l.apply('a',{...input,allocatedPayment:999})]);assert.equal(r[0].status,'fulfilled');assert.equal(r[1].status,'rejected');await l.cancel('a');assert.equal((await l.snapshot()).balanceCents,100000);});
test('Distinct payments serialize against updated balance',async()=>{const l=create(100000);await Promise.all([l.apply('a',{...input,allocatedPayment:600}),l.apply('b',{...input,allocatedPayment:400})]);assert.equal((await l.snapshot()).balanceCents,0);});
test('Queued input is detached from caller mutations',async()=>{const l=create(100000);const i={...input};const p=l.apply('a',i);i.allocatedPayment=1;await p;assert.equal((await l.snapshot()).balanceCents,200);});
