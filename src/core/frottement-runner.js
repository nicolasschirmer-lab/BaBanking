import {simulateFrottement} from './frottement.js';
import {createFrottementLedger} from './frottement-ledger.js';
import {resolveFrottementPolicy} from './frottement-policy.js';
import {createQueuedFrottementLedger} from './frottement-queue.js';
const base={invoiceExists:true,currency:'EUR',paymentCurrency:'EUR',paymentType:'final',threshold:5,inclusive:true,blockingDispute:false,authorized:true};
const specs=[
[1,1000,1000,{},'exact',0],[2,1000,998,{},'eligible',200],[3,1000,995,{},'eligible',500],[4,1000,994.99,{},'above-threshold',501],[5,1000,1002,{},'overpayment',-200],[6,1000,998,{paymentType:'partial'},'partial-or-unqualified',200],[7,1000,998,{threshold:null},'policy-missing',200],[8,1000,998,{blockingDispute:true},'control-blocked',200],[10,1000,998,{paymentCurrency:'USD'},'currency-blocked',null],[11,980,980,{},'exact',0],[13,1000,995,{threshold:null,relativePercent:0.5},'eligible',500],[14,1000,996,{relativePercent:0.3,combination:'AND'},'above-threshold',400],[16,1000,997,{cumulativeLimit:5,priorAdjustment:3},'cumulative-limit',300],[17,1000,998,{authorized:false},'control-blocked',200],[18,null,998,{invoiceExists:false},'unknown-invoice',null],[19,1000,998,{reason:'bank-fees'},'manual-review',200]];
export const frottementCaseIds=Object.freeze(Array.from({length:20},(_,i)=>'TC-FROT-'+String(i+1).padStart(3,'0')));
export async function runFrottementCampaign(selected=frottementCaseIds){
 if(!Array.isArray(selected)||!selected.length||new Set(selected).size!==selected.length||selected.some(id=>!frottementCaseIds.includes(id)))throw Error('Périmètre Frottement invalide.');
 const selection=new Set(selected);
 const cases=[];
 const run=async(n,expected,execute)=>{const id='TC-FROT-'+String(n).padStart(3,'0');if(!selection.has(id))return;try{const actual=await execute();cases.push({id,expected,actual,status:JSON.stringify(actual)===JSON.stringify(expected)?'passed':'failed'});}catch(e){cases.push({id,expected,actual:null,error:String(e),status:'failed'});}};
 for(const [n,remainingDue,allocatedPayment,patch,decision,gapCents] of specs) await run(n,{decision,gapCents,posted:false},()=>simulateFrottement({...base,remainingDue,allocatedPayment,...patch}));
 await run(9,{balance:200,replay:true,events:1},()=>{const l=createFrottementLedger(100000),i={...base,allocatedPayment:998};l.apply('a',i);const r=l.apply('a',i);const s=l.snapshot();return {balance:s.balanceCents,replay:r.replay,events:s.audit.length};});
 await run(12,{balance:100000,events:2},()=>{const l=createFrottementLedger(100000);l.apply('a',{...base,allocatedPayment:998},true);l.cancel('a');const s=l.snapshot();return {balance:s.balanceCents,events:s.audit.length};});
 await run(15,{before:'eligible',after:'above-threshold'},()=>{const versions=[{id:'v1',from:'2026-01-01',to:'2027-01-01',policy:{threshold:5}},{id:'v2',from:'2027-01-01',to:null,policy:{threshold:3}}];const decision=date=>simulateFrottement({...base,remainingDue:1000,allocatedPayment:996,...resolveFrottementPolicy(versions,date).policy}).decision;return {before:decision('2026-12-31'),after:decision('2027-01-01')};});
 await run(20,{balance:0,events:1,replays:1,adjustment:200},async()=>{const l=createQueuedFrottementLedger(100000),i={...base,allocatedPayment:998};const r=await Promise.all([l.apply('a',i,true),l.apply('a',i,true)]);const s=await l.snapshot();return {balance:s.balanceCents,events:s.audit.length,replays:r.filter(x=>x.replay===true).length,adjustment:r.find(x=>!x.replay).adjustmentCents};});
 cases.sort((a,b)=>a.id.localeCompare(b.id));
 const passed=cases.filter(c=>c.status==='passed').length,failed=cases.filter(c=>c.status==='failed').length,blocked=cases.filter(c=>c.status==='blocked').length;
 return {scope:'illustrative simulation assertions only',cases,passed,failed,blocked,qualified:cases.length===20&&passed===20&&failed===0&&blocked===0};
}
