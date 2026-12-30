import {simulateFrottement} from './frottement.js';
import {createFrottementLedger} from './frottement-ledger.js';
const base={invoiceExists:true,currency:'EUR',paymentCurrency:'EUR',paymentType:'final',threshold:5,inclusive:true,blockingDispute:false,authorized:true};
const specs=[
[1,1000,1000,{},'exact',0],[2,1000,998,{},'eligible',200],[3,1000,995,{},'eligible',500],[4,1000,994.99,{},'above-threshold',501],[5,1000,1002,{},'overpayment',-200],[6,1000,998,{paymentType:'partial'},'partial-or-unqualified',200],[7,1000,998,{threshold:null},'policy-missing',200],[8,1000,998,{blockingDispute:true},'control-blocked',200],[10,1000,998,{paymentCurrency:'USD'},'currency-blocked',null],[11,980,980,{},'exact',0],[13,1000,995,{threshold:null,relativePercent:0.5},'eligible',500],[14,1000,996,{relativePercent:0.3,combination:'AND'},'above-threshold',400],[16,1000,997,{cumulativeLimit:5,priorAdjustment:3},'cumulative-limit',300],[17,1000,998,{authorized:false},'control-blocked',200],[18,null,998,{invoiceExists:false},'unknown-invoice',null],[19,1000,998,{reason:'bank-fees'},'manual-review',200]];
export function runFrottementCampaign(){
 const cases=[];
 const run=(n,expected,execute)=>{const id='TC-FROT-'+String(n).padStart(3,'0');try{const actual=execute();cases.push({id,expected,actual,status:JSON.stringify(actual)===JSON.stringify(expected)?'passed':'failed'});}catch(e){cases.push({id,expected,actual:null,error:String(e),status:'failed'});}};
 for(const [n,remainingDue,allocatedPayment,patch,decision,gapCents] of specs) run(n,{decision,gapCents,posted:false},()=>simulateFrottement({...base,remainingDue,allocatedPayment,...patch}));
 run(9,{balance:200,replay:true,events:1},()=>{const l=createFrottementLedger(100000),i={...base,allocatedPayment:998};l.apply('a',i);const r=l.apply('a',i);const s=l.snapshot();return {balance:s.balanceCents,replay:r.replay,events:s.audit.length};});
 run(12,{balance:100000,events:2},()=>{const l=createFrottementLedger(100000);l.apply('a',{...base,allocatedPayment:998},true);l.cancel('a');const s=l.snapshot();return {balance:s.balanceCents,events:s.audit.length};});
 for(const [n,reason] of [[15,'Effective-date policy selection not implemented'],[20,'Concurrent transaction isolation not implemented']]) cases.push({id:'TC-FROT-'+String(n).padStart(3,'0'),status:'blocked',reason});
 cases.sort((a,b)=>a.id.localeCompare(b.id));
 const passed=cases.filter(c=>c.status==='passed').length,failed=cases.filter(c=>c.status==='failed').length,blocked=cases.filter(c=>c.status==='blocked').length;
 return {scope:'illustrative simulation assertions only',cases,passed,failed,blocked,qualified:cases.length===20&&passed===20&&failed===0&&blocked===0};
}
