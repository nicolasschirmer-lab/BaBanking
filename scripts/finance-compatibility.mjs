// Differential test against the actual legacy checkout. No network or customer data.
// node scripts/finance-compatibility.mjs <baseline-checkout> <candidate-checkout>
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const [base,current]=process.argv.slice(2);
if(!base||!current)throw Error('Usage: <baseline-checkout> <candidate-checkout>');
const [old,newer]=await Promise.all([base,current].map(p=>import(pathToFileURL(resolve(p,'finance.js')).href)));
let legacyCredit=0,legacyAmortization=0,legacyFactoring=0,activeCredit=0,activeInvoice=0,maxDelta=0;
function equivalent(a,b,path=''){
 if(typeof a==='number'&&typeof b==='number'){
  assert.ok(Number.isFinite(a)&&Number.isFinite(b),path);
  const delta=Math.abs(a-b);maxDelta=Math.max(maxDelta,delta);
  assert.ok(delta<=1e-8*Math.max(1,Math.abs(a),Math.abs(b)),`${path}: ${a} vs ${b}`);return;
 }
 if(a&&b&&typeof a==='object'&&typeof b==='object'){
  assert.deepEqual(Object.keys(a),Object.keys(b),path);
  for(const key of Object.keys(a))equivalent(a[key],b[key],path+'.'+key);
 }else assert.deepEqual(a,b,path);
}
function legacyActiveCredit({capital:c,rate,months:n,fees:f,insurance:a}){
 const r=rate/1200,m=r?c*r/(1-(1+r)**-n):c/n;
 let lo=0,hi=1;
 for(let i=0;i<80;i++){const q=(lo+hi)/2,pv=(m+a)*(1-(1+q)**-n)/q;if(pv>c-f)lo=q;else hi=q;}
 return {monthly:m,annual:((1+(lo+hi)/2)**12-1)*100,cost:n*(m+a)+f-c};
}
for(const capital of [1200,100000,250000])for(const rate of [0,.01,.5,2.4,3.5,7.25,15])for(const months of [1,12,120,240]){
 const input={capital,rate,months,fees:capital*.005,insurance:10};
 equivalent(old.payment(capital,rate,months),newer.payment(capital,rate,months),'payment');
 equivalent(old.taeg(input),newer.taeg(input),'taeg');legacyCredit++;
 const amort={...input,defer:Math.min(months-1,3)};
 equivalent(old.amortize(amort),newer.amortize(amort),'amortize');legacyAmortization++;
 const a=legacyActiveCredit(input),b=newer.simulateCredit(input);
 for(const key of ['monthly','annual','cost'])equivalent(a[key],b[key],'app.'+key);
 activeCredit++;
}
for(const receivables of [0,10000,100000])for(const advance of [0,50,90,100])for(const reserve of [0,10,100]){
 const input={receivables,advance,reserve,revenue:receivables*12,average:receivables,rate:4.5,days:30};
 equivalent(old.factoring(input),newer.factoring(input),'factoring');legacyFactoring++;
}
for(const invoiceAmount of [100,10000,250000])for(const advance of [0,50,90,100])for(const commission of [0,1,5])for(const days of [0,30,60]){
 const rate=5,gross=invoiceAmount*advance/100,fee=invoiceAmount*commission/100,interest=gross*rate/100*days/360;
 const a={gross,unfunded:invoiceAmount-gross,fee,interest,net:gross-fee-interest},b=newer.simulateInvoiceFinancing({invoiceAmount,advance,commission,rate,days,dayBasis:360});
 for(const key of Object.keys(a))equivalent(a[key],b[key],'invoice.'+key);
 activeInvoice++;
}
console.log(JSON.stringify({legacyCredit,legacyAmortization,legacyFactoring,activeCredit,activeInvoice,total:legacyCredit+legacyAmortization+legacyFactoring+activeCredit+activeInvoice,maxAbsoluteDifference:maxDelta,relativeTolerance:1e-8},null,2));
