import test from 'node:test';
import assert from 'node:assert/strict';
import {createBudget} from '../src/core/maestro-budget.js';
const scope={tenantId:'t',periodId:'2026-12'};
const setup=()=>createBudget({...scope,limitCents:100});
test('reservations prevent concurrent oversubscription in one instance',()=>{const b=setup();assert.equal(b.reserve({...scope,id:'a',estimateCents:70}).allowed,true);assert.equal(b.reserve({...scope,id:'b',estimateCents:40}).allowed,false);assert.equal(b.snapshot().availableCents,30);});
test('settlement releases unused estimate and prevents duplicate charge',()=>{const b=setup();b.reserve({...scope,id:'a',estimateCents:70});assert.equal(b.settle({...scope,id:'a',actualCents:50}).availableCents,50);assert.throws(()=>b.settle({...scope,id:'a',actualCents:50}));});
test('record real overrun and block further reservations',()=>{const b=setup();b.reserve({...scope,id:'a',estimateCents:90});assert.equal(b.settle({...scope,id:'a',actualCents:110}).overrun,true);assert.equal(b.reserve({...scope,id:'b',estimateCents:1}).allowed,false);});
test('scope, cancellation and invalid amounts',()=>{const b=setup();assert.throws(()=>b.reserve({...scope,tenantId:'other',id:'a',estimateCents:1}));assert.throws(()=>b.reserve({...scope,id:'a',estimateCents:-1}));b.reserve({...scope,id:'a',estimateCents:40});assert.throws(()=>b.cancel({...scope,id:'a'}));assert.equal(b.cancel({...scope,id:'a',confirmedNoCharge:true}).availableCents,100);assert.throws(()=>b.reserve({...scope,id:'a',estimateCents:1}));});
