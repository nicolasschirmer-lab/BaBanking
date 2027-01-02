import test from 'node:test';
import assert from 'node:assert/strict';
import {allocateCumulative} from './allocate.mjs';
const r=(entryId,kind,signedAmountMinor,extra={})=>({entryId,kind,signedAmountMinor,adherentId:'A',debtorId:'D',currency:'EUR',entryDate:'2027-01-01',...extra});
const ctx={tenantId:'demo',completeHistory:true};
test('partial then full and excess',()=>{const x=allocateCumulative([r('F','invoice','100'),r('P1','payment','-40',{invoiceReference:'F'}),r('P2','credit','-80',{invoiceReference:'F'})],ctx);assert.deepEqual(x.allocations.map(a=>a.amountMinor),['40','60']);assert.equal(x.balances[0].residualMinor,'0');assert.equal(x.anomalies[0].unallocatedMinor,'20')});
test('no cross debtor matching',()=>assert.equal(allocateCumulative([r('F','invoice','100'),r('P','payment','-40',{invoiceReference:'F',debtorId:'X'})],ctx).anomalies[0].code,'ORPHAN'));
test('reject incomplete history',()=>assert.throws(()=>allocateCumulative([],{tenantId:'demo'}),/COMPLETE_HISTORY/));
test('OD manual review',()=>assert.equal(allocateCumulative([r('O','adjustment','10')],ctx).anomalies[0].code,'OD_REVIEW'));
