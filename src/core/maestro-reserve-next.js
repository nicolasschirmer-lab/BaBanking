import {selectCompatiblePortfolioWork} from './maestro-blocker-policy.js';
// Selection and reservation only; never starts work or grants financial authority.
export async function reserveNextWork({snapshot,leases,ttlMs}) {
 if(leases?.mode!=='postgres'||typeof leases.acquire!=='function') throw new TypeError('Durable lease adapter required');
 if(!Number.isInteger(ttlMs)||ttlMs<1||ttlMs>2147483647) throw new TypeError('Invalid TTL');
 const stable=structuredClone(snapshot);
 const attempted=new Set(stable.attempted??[]);
 while(true){
  const decision=selectCompatiblePortfolioWork({...stable,attempted:[...attempted]});
  if(decision.status!=='selected') return decision;
  const item=stable.items.find(i=>i.id===decision.id);
  const result=await leases.acquire({workId:item.id,agentId:item.agentId,environmentId:item.environmentId,ttlMs});
  if(result?.status==='busy'){attempted.add(item.id);continue;}
  if(result?.status!=='acquired'||result.lease?.workId!==item.id||result.lease?.agentId!==item.agentId||result.lease?.environmentId!==item.environmentId||typeof result.lease?.token!=='string')throw new Error('Invalid reservation response; reconciliation required');
  return {status:'reserved',id:item.id,lease:result.lease};
 }
}
