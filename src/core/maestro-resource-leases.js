// Single-process test fixture only. Production requires durable transactional leases.
export function createResourceLeaseFixture() {
 const leases=new Map();
 let sequence=0;
 return {
  mode:'test-fixture',
  acquire({workId,agentId,environmentId,now,ttlMs}) {
   if (![workId,agentId,environmentId].every(v=>typeof v==='string'&&v.trim()) ||
       !Number.isSafeInteger(now)||now<0||!Number.isSafeInteger(ttlMs)||ttlMs<=0||
       !Number.isSafeInteger(now+ttlMs)) throw new TypeError('Invalid lease request');
   // Expiration alone cannot prove that the old worker has stopped.
   for(const lease of leases.values()) {
    if(lease.workId===workId||lease.agentId===agentId||lease.environmentId===environmentId)
     return {status:'busy'};
   }
   if(sequence===Number.MAX_SAFE_INTEGER) throw new Error('Lease sequence exhausted');
   const token=++sequence;
   const lease={token,workId,agentId,environmentId,expiresAt:now+ttlMs};
   leases.set(token,lease);
   return {status:'acquired',lease:{...lease}};
  },
  release(token,workId,{workerStopped=false}={}) {
   const lease=leases.get(token);
   if(!lease||lease.workId!==workId||workerStopped!==true) return false;
   return leases.delete(token);
  },
  snapshot(){return [...leases.values()].map(l=>({...l}));}
 };
}
