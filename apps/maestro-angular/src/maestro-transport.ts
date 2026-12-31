export async function readMaestro(endpoint:'anomalies'|'dashboard'|'recovery',scope:{tenantId:string;projectId:string},credential:string,signal?:AbortSignal,runId?:string):Promise<unknown>{
  if(!credential||!scope.tenantId||!scope.projectId||(endpoint==='recovery'&&!runId))throw Error('INVALID_REQUEST');
  signal?.throwIfAborted();
  const params=new URLSearchParams({projectId:scope.projectId});
  if(endpoint==='recovery'&&runId)params.set('runId',runId);
  const response=await fetch('/api/maestro/'+endpoint+'?'+params,{headers:{Authorization:'Bearer '+credential},cache:'no-store',redirect:'error',signal});
  signal?.throwIfAborted();
  if(response.status===401||response.status===403)throw Error('FORBIDDEN');
  if(!response.ok)throw Error('UNAVAILABLE');
  const data:unknown=await response.json();
  signal?.throwIfAborted();
  return data;
 }
