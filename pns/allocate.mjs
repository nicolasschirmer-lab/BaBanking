import {compareSnapshots} from './compare.mjs';
// Full cumulative replay only: requires complete history, not opening balances.
export function allocateCumulative(rows,{tenantId,completeHistory=false}={}){
 if(completeHistory!==true)throw new Error('COMPLETE_HISTORY_REQUIRED');
 compareSnapshots([],rows,{tenantId,mode:'cumulative'});
 const scope=r=>JSON.stringify([r.adherentId,r.debtorId,r.currency,r.invoiceReference]);
 const invoices=new Map(), allocations=[], anomalies=[], balances=[];
 for(const r of rows){
 if(typeof r.entryDate!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(r.entryDate)||!Number.isFinite(Date.parse(r.entryDate))||new Date(r.entryDate).toISOString().slice(0,10)!==r.entryDate)throw new Error('INVALID_DATE');
 if(r.kind==='invoice'){
 const key=scope({...r,invoiceReference:r.invoiceReference||r.entryId});
 const list=invoices.get(key)||[];const b={row:r,remaining:BigInt(r.signedAmountMinor)};list.push(b);invoices.set(key,list);balances.push(b);
 }}
 const ordered=rows.filter(r=>r.kind!=='invoice').sort((a,b)=>{const x=JSON.stringify([a.entryDate,a.adherentId,a.debtorId,a.currency,a.entryId]),y=JSON.stringify([b.entryDate,b.adherentId,b.debtorId,b.currency,b.entryId]);return x<y?-1:x>y?1:0});
 for(const r of ordered){
 const base={adherentId:r.adherentId,debtorId:r.debtorId,currency:r.currency,sourceId:r.entryId};
 if(r.kind==='adjustment'){anomalies.push({...base,code:'OD_REVIEW',signedAmountMinor:r.signedAmountMinor});continue;}
 const amount=-BigInt(r.signedAmountMinor),targets=r.invoiceReference?invoices.get(scope(r))||[]:[];
 if(targets.length!==1){anomalies.push({...base,code:targets.length?'AMBIGUOUS':'ORPHAN',unallocatedMinor:amount.toString()});continue;}
 const t=targets[0];
 if(t.row.entryDate>r.entryDate){anomalies.push({...base,code:'FUTURE_INVOICE',unallocatedMinor:amount.toString()});continue;}
 const applied=amount<t.remaining?amount:t.remaining;t.remaining-=applied;
 if(applied>0n)allocations.push({...base,targetId:t.row.entryId,amountMinor:applied.toString(),residualMinor:t.remaining.toString(),status:t.remaining===0n?'FULL':'PARTIAL'});
 if(amount>applied)anomalies.push({...base,code:'EXCESS',unallocatedMinor:(amount-applied).toString()});
 }
 return {allocations,anomalies,balances:balances.map(({row,remaining})=>({adherentId:row.adherentId,debtorId:row.debtorId,currency:row.currency,entryId:row.entryId,residualMinor:remaining.toString()}))};
}
