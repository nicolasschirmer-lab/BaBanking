const endpoints=new Set(['dashboard','anomalies','recovery','supervision','supervision/start','supervision/stop']);
export async function requestMaestro({endpoint,projectId,runId,credential,fetchImpl=globalThis.fetch,signal}){
 if(!endpoints.has(endpoint)||!projectId||!credential)throw Error('INVALID_REQUEST');
 if(signal?.aborted)throw Error('ABORTED');
 const params=new URLSearchParams({projectId});
 if(endpoint==='recovery'){if(!runId)throw Error('INVALID_REQUEST');params.set('runId',runId);}
 const response=await fetchImpl('/api/maestro/'+endpoint+'?'+params,{method:endpoint==='supervision/start'||endpoint==='supervision/stop'?'POST':'GET',headers:{Authorization:'Bearer '+credential},cache:'no-store',redirect:'error',signal});
 if(signal?.aborted)throw Error('ABORTED');
 if(response.status===401||response.status===403)throw Error('FORBIDDEN');
 if(!response.ok)throw Error('UNAVAILABLE');
 const data=await response.json();
 if(signal?.aborted)throw Error('ABORTED');
 return data;
}
