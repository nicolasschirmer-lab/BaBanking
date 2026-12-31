import test from 'node:test';
import assert from 'node:assert/strict';
import * as facade from '../finance.js';
import * as engine from '../src/core/finance-engine.js';
const {payment,taeg,amortize,factoring,simulateCredit,simulateInvoiceFinancing,simpleAnnualInterest}=engine;
const close=(a,b,tol=1e-9)=>assert.ok(Math.abs(a-b)<=tol*Math.max(1,Math.abs(b)),`${a} ≠ ${b}`);
const p={capital:200000,rate:3.5,months:240,fees:1000,insurance:30};
test('legacy API and new consumers use the same exported functions',()=>{
 for(const key of ['payment','taeg','amortize','factoring','simulateCredit','simulateInvoiceFinancing','simpleAnnualInterest'])assert.equal(facade[key],engine[key]);
});
test('credit quote and schedule reuse existing common engines exactly',()=>{
 const r=simulateCredit(p),q=taeg(p),a=amortize(p);
 for(const key of Object.keys(q))assert.equal(r[key],q[key]);
 assert.deepEqual(r.rows,a.rows);assert.equal(r.indicative,true);assert.equal(r.rows.at(-1).balance,0);
 close(r.rows.reduce((s,x)=>s+x.principal,0),p.capital);
 close(r.cost,p.fees+a.interestTotal+a.insuranceTotal,1e-8);
});
test('existing mainstream credit simulation retains the visible values',()=>{
 const r=simulateCredit(p);
 assert.equal(r.monthly.toFixed(2),'1159.92');assert.equal(r.annual.toFixed(2),'3.92');assert.equal(r.cost.toFixed(2),'86580.66');
});
test('zero-rate, no fees, no insurance yields zero annual cost',()=>{
 const r=simulateCredit({capital:1200,rate:0,months:12});
 assert.equal(r.monthly,100);assert.equal(r.annual,0);assert.equal(r.cost,0);assert.equal(r.rows.at(-1).balance,0);
});
test('very small nominal rates remain finite and near zero-rate payment',()=>{
 close(payment(100000,1e-12,120),100000/120,1e-10);
 const r=simulateCredit({capital:100000,rate:1e-12,months:120});
 assert.ok(Number.isFinite(r.annual));assert.equal(r.rows.at(-1).balance,0);
});
test('discounted payments reconcile with net proceeds in indicative model',()=>{
 const r=simulateCredit(p),monthly=Math.expm1(Math.log1p(r.annual/100)/12);
 let pv=0;for(let i=1;i<=p.months;i++)pv+=r.withInsurance/(1+monthly)**i;
 close(pv,p.capital-p.fees,1e-9);
});
test('deferred amortization contract retained',()=>{
 const r=amortize({capital:50000,rate:4,months:60,defer:4,insurance:15});
 assert.ok(r.rows.slice(0,4).every(x=>x.principal===0));assert.equal(r.rows.at(-1).balance,0);
 close(r.rows.reduce((s,x)=>s+x.principal,0),50000);assert.equal(r.insuranceTotal,900);
});
test('the two interest bases remain explicit and distinct',()=>{
 assert.equal(simpleAnnualInterest({principal:9000,annualRate:5,days:60,dayBasis:360}),75);
 close(simpleAnnualInterest({principal:9000,annualRate:5,days:60,dayBasis:365}),73.97260273972603);
 assert.throws(()=>simpleAnnualInterest({principal:9000,annualRate:5,days:60}),/base annuelle/);
 assert.throws(()=>simpleAnnualInterest({principal:9000,annualRate:5,days:60,dayBasis:366}),/base annuelle/);
});
test('invoice simulation retains previous commission and net formula',()=>{
 const r=simulateInvoiceFinancing({invoiceAmount:10000,advance:90,commission:1,rate:5,days:60,dayBasis:360});
 assert.deepEqual(r,{method:'invoice-financing-indicative',indicative:true,dayBasis:360,gross:9000,unfunded:1000,fee:100,interest:75,net:8825});
});
test('invoice raw net can be negative, unlike reserve model',()=>{
 const r=simulateInvoiceFinancing({invoiceAmount:100,advance:0,commission:10,rate:0,days:0,dayBasis:360});
 assert.equal(r.net,-10);
 const f=factoring({receivables:100,advance:0,reserve:10,revenue:0,average:0,rate:0,days:0});
 assert.equal(f.net,0);assert.equal(f.dso,null);
});
test('legacy factoring preserves reserve, DSO and 365-day calculation',()=>{
 const f=factoring({receivables:100000,advance:90,reserve:10,revenue:1200000,average:150000,rate:4.5,days:30});
 assert.equal(f.gross,90000);assert.equal(f.hold,10000);assert.equal(f.net,80000);assert.equal(f.dso,45.625);close(f.cost,90000*4.5/100*30/365);
});
test('invalid inputs, out-of-range durations and nonfinite values rejected',()=>{
 for(const extra of [{capital:0},{rate:-1},{months:1201},{months:1.5},{fees:200000},{insurance:-1},{capital:Infinity},{rate:NaN}])assert.throws(()=>simulateCredit({...p,...extra}));
 assert.throws(()=>amortize({capital:1000,rate:0,months:1201,defer:1}));
 assert.throws(()=>simulateInvoiceFinancing({invoiceAmount:0,advance:90,commission:1,rate:5,days:60,dayBasis:360}));
 assert.throws(()=>simulateInvoiceFinancing({invoiceAmount:1e308,advance:100,commission:1,rate:5,days:60,dayBasis:360}));
 assert.throws(()=>factoring({receivables:10,advance:101,reserve:0,revenue:0,average:0,rate:0,days:0}));
});
test('extreme fee case never silently caps the calculated rate',()=>{
 const r=simulateCredit({capital:1000,rate:0,months:1,fees:800});
 close(r.annual,((1+4)**12-1)*100,1e-10);
 assert.throws(()=>simulateCredit({capital:1000,rate:0,months:1,fees:999}),/hors plage/);
});
