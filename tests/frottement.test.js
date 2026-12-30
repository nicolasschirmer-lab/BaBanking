import test from 'node:test';
import assert from 'node:assert/strict';
import {simulateFrottement as sim} from '../src/core/frottement.js';
const base={invoiceExists:true,remainingDue:1000,allocatedPayment:998,currency:'EUR',paymentCurrency:'EUR',paymentType:'final',threshold:5,inclusive:true,blockingDispute:false,authorized:true};
const cases=[
['exact',{allocatedPayment:1000},'exact',0],
['below',{},'eligible',200],
['boundary',{allocatedPayment:995},'eligible',500],
['above',{allocatedPayment:994.99},'above-threshold',501],
['overpayment',{allocatedPayment:1002},'overpayment',-200],
['partial',{paymentType:'partial'},'partial-or-unqualified',200],
['missing threshold',{threshold:null},'policy-missing',200],
['dispute',{blockingDispute:true},'control-blocked',200],
['currency',{paymentCurrency:'USD'},'currency-blocked',null],
['credit note',{remainingDue:980,allocatedPayment:980},'exact',0],
['relative',{threshold:null,relativePercent:0.5,allocatedPayment:995},'eligible',500],
['AND',{relativePercent:0.3,combination:'AND',allocatedPayment:996},'above-threshold',400],
['cumulative',{cumulativeLimit:5,priorAdjustment:3,allocatedPayment:997},'cumulative-limit',300],
['unauthorized',{authorized:false},'control-blocked',200],
['orphan',{invoiceExists:false},'unknown-invoice',null],
['fees',{reason:'bank-fees'},'manual-review',200],
['exclusive',{inclusive:false,allocatedPayment:995},'above-threshold',500],
['unknown authorization',{authorized:undefined},'control-blocked',200]
];
for(const [name,patch,decision,gapCents] of cases) test(name,()=>assert.deepEqual(sim({...base,...patch}),{decision,gapCents,posted:false}));
test('invalid amount rejected',()=>assert.throws(()=>sim({...base,allocatedPayment:NaN})));
