// Dedicated controller database client; no in-memory fallback.
export function createPostgresExecutionState(client) {
 if(typeof client?.query!=='function') throw new TypeError('Missing controller database client');
 const token=t=>{if(typeof t!=='string'||!/^[1-9][0-9]{0,18}$/.test(t)||BigInt(t)>9223372036854775807n)throw new TypeError('Invalid token');return t;};
 const revision=r=>{if(!Number.isSafeInteger(r)||r<0)throw new TypeError('Invalid revision');return r;};
 const id=s=>{if(typeof s!=='string'||!s.trim())throw new TypeError('Invalid identity');return s;};
 async function call(sql,params){const result=await client.query(sql,params);if(result?.rows?.length!==1||typeof result.rows[0].ok!=='boolean')throw new Error('Unconfirmed database result');return result.rows[0].ok;}
 return Object.freeze({mode:'postgres',
 async orphans(after='0',limit=100){
  if(after!=='0')token(after);
  if(!Number.isInteger(limit)||limit<1||limit>500)throw new TypeError('Invalid page size');
  const result=await client.query('SELECT * FROM maestro.orphan_reservations($1::bigint,$2::integer)',[after,limit]);
  if(!Array.isArray(result?.rows)||result.rows.length>limit)throw new Error('Invalid orphan page');
  let previous=BigInt(after);
  return result.rows.map(row=>{
   const t=token(row.token);
   if(BigInt(t)<=previous)throw new Error('Unordered orphan page');
   previous=BigInt(t);
   return {token:t,workId:id(row.work_id),agentId:id(row.agent_id),environmentId:id(row.environment_id),acquiredAt:row.acquired_at,expiresAt:row.expires_at};
  });
 },
 async pending(after='0',limit=100){
  if(after!=='0')token(after);
  if(!Number.isInteger(limit)||limit<1||limit>500)throw new TypeError('Invalid page size');
  const result=await client.query('SELECT * FROM maestro.pending_executions($1::bigint,$2::integer)',[after,limit]);
  if(!Array.isArray(result?.rows)||result.rows.length>limit)throw new Error('Invalid recovery page');
  let previous=BigInt(after);
  return result.rows.map(row=>{
   const t=token(row.token);
   if(BigInt(t)<=previous)throw new Error('Unordered recovery page');
   previous=BigInt(t);
   if(typeof row.revision!=='string'||!/^[0-9]+$/.test(row.revision))throw new Error('Invalid recovery revision');
   const rev=revision(Number(row.revision));
   if(typeof row.lease_present!=='boolean'||!['RESERVED','STARTING','RUNNING','STOPPING','STOPPED','RECONCILIATION_REQUIRED'].includes(row.state))throw new Error('Invalid recovery state');
   return {token:t,workId:id(row.work_id),executionId:row.execution_id===null?null:id(row.execution_id),state:row.state,revision:rev,leasePresent:row.lease_present,updatedAt:row.updated_at};
  });
 },
 register:(t,w)=>call('SELECT maestro.register_execution($1::bigint,$2::text) AS ok',[token(t),id(w)]),
 transition:(t,r,next,e=null)=>{if(!['STARTING','RUNNING','STOPPING','STOPPED','RECONCILIATION_REQUIRED'].includes(next))throw new TypeError('Invalid transition');return call('SELECT maestro.transition_execution($1::bigint,$2::bigint,$3::text,$4::text) AS ok',[token(t),revision(r),next,e===null?null:id(e)]);},
 release:(t,r,e)=>call('SELECT maestro.release_stopped_execution($1::bigint,$2::bigint,$3::text) AS ok',[token(t),revision(r),id(e)])
 });
}
