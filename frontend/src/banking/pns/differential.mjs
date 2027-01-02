import {compareSnapshots} from './compare.mjs';
import {allocateCumulative} from './allocate.mjs';
// Simulation only: opening replay must be independently reconciled with actual allocations.
export function allocateDifferential(before,after,{tenantId,completeHistory=false}={}){
 if(completeHistory!==true)throw new Error('COMPLETE_HISTORY_REQUIRED');
 const comparison=compareSnapshots(before,after,{tenantId,mode:'cumulative'});
 if(comparison.rows.some(r=>r.status==='removed'||r.status==='modified'))throw new Error('HISTORY_CHANGED');
 const key=r=>JSON.stringify([r.adherentId,r.debtorId,r.currency,r.entryId]);
 const old=new Map(before.map(r=>[key(r),r]));
 for(const r of after){const previous=old.get(key(r));if(previous&&previous.entryDate!==r.entryDate)throw new Error('HISTORY_CHANGED')}
 const opening=allocateCumulative(before,{tenantId,completeHistory:true});
 const closing=allocateCumulative(after,{tenantId,completeHistory:true});
 const sourceKey=r=>JSON.stringify([r.adherentId,r.debtorId,r.currency,r.sourceId]);
 const previous=new Map(opening.allocations.map(r=>[sourceKey(r),r]));
 const current=new Map(closing.allocations.map(r=>[sourceKey(r),r]));
 for(const [k,r] of previous){const next=current.get(k);if(!next||JSON.stringify(r)!==JSON.stringify(next))throw new Error('OPENING_ALLOCATION_CHANGED')}
 const allocations=closing.allocations.filter(r=>!previous.has(sourceKey(r)));
 if(allocations.some(r=>old.has(sourceKey(r))))throw new Error('HISTORICAL_SOURCE_REALLOCATION');
 return {allocations,anomalies:closing.anomalies,balances:closing.balances,simulationOnly:true};
}
