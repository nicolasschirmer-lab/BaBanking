// Dedicated controller database client; no in-memory fallback.
export function createPostgresExecutionState(client) {
 if(typeof client?.query!=='function') throw new TypeError('Missing controller database client');
 const token=t=>{if(typeof t!=='string'||!/^[1-9][0-9]{0,18}$/.test(t)||BigInt(t)>9223372036854775807n)throw new TypeError('Invalid token');return t;};
 const revision=r=>{if(!Number.isSafeInteger(r)||r<0)throw new TypeError('Invalid revision');return r;};
 const id=s=>{if(typeof s!=='string'||!s.trim())throw new TypeError('Invalid identity');return s;};
 async function call(sql,params){const result=await client.query(sql,params);if(result?.rows?.length!==1||typeof result.rows[0].ok!=='boolean')throw new Error('Unconfirmed database result');return result.rows[0].ok;}
 return Object.freeze({mode:'postgres',
 register:(t,w)=>call('SELECT maestro.register_execution($1::bigint,$2::text) AS ok',[token(t),id(w)]),
 transition:(t,r,next,e=null)=>{if(!['STARTING','RUNNING','STOPPING','STOPPED','RECONCILIATION_REQUIRED'].includes(next))throw new TypeError('Invalid transition');return call('SELECT maestro.transition_execution($1::bigint,$2::bigint,$3::text,$4::text) AS ok',[token(t),revision(r),next,e===null?null:id(e)]);},
 release:(t,r,e)=>call('SELECT maestro.release_stopped_execution($1::bigint,$2::bigint,$3::text) AS ok',[token(t),revision(r),id(e)])
 });
}
