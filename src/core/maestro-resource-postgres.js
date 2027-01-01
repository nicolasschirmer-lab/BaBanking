// Inject separate least-privilege PostgreSQL clients. No in-memory fallback.
export function createPostgresResourceLeases({scheduler,controller}) {
 if(typeof scheduler?.query!=='function'||typeof controller?.query!=='function'||scheduler===controller) throw new TypeError('Separate database clients required');
 const validId=v=>typeof v==='string'&&v.trim().length>0;
 const validToken=v=>typeof v==='string'&&/^[1-9][0-9]{0,18}$/.test(v)&&BigInt(v)<=9223372036854775807n;
 const row=result=>{if(!Array.isArray(result?.rows)||result.rows.length!==1)throw new Error('Invalid database response');return result.rows[0];};
 return {
  mode:'postgres',
  async acquire({workId,agentId,environmentId,ttlMs}) {
   if(![workId,agentId,environmentId].every(validId)||!Number.isInteger(ttlMs)||ttlMs<1||ttlMs>2147483647)throw new TypeError('Invalid lease request');
   const {token}=row(await scheduler.query('SELECT maestro.acquire_registered_lease($1,$2,$3,$4)::text AS token',[workId,agentId,environmentId,ttlMs]));
   if(token===null)return {status:'busy'};
   if(!validToken(token))throw new Error('Invalid lease token');
   return {status:'acquired',lease:{token,workId,agentId,environmentId}};
  },
  async release(token,workId,{workerStopped=false}={}) {
   if(!validToken(token)||!validId(workId))throw new TypeError('Invalid release request');
   if(workerStopped!==true)return false;
   const {released}=row(await controller.query('SELECT maestro.release_lease($1::bigint,$2,$3) AS released',[token,workId,true]));
   if(typeof released!=='boolean')throw new Error('Invalid release response');
   return released;
  }
 };
}
