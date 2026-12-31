// Explicit modes: never mix a bearer credential with an ambient session cookie.
export type MaestroReadCredential=string|Readonly<{mode:'cookie'}>;
type Endpoint='anomalies'|'dashboard'|'recovery';
type Scope={tenantId:string;projectId:string};
const nonempty=(value:unknown):value is string=>typeof value==='string'&&value.trim().length>0;
export async function readMaestro(endpoint:Endpoint,scope:Scope,credential:MaestroReadCredential,signal?:AbortSignal,runId?:string):Promise<unknown>{
 const bearer=nonempty(credential);
 const cookie=typeof credential==='object'&&credential!==null&&!Array.isArray(credential)&&Object.keys(credential).length===1&&Object.hasOwn(credential,'mode')&&credential.mode==='cookie';
 if(!['anomalies','dashboard','recovery'].includes(endpoint)||(!bearer&&!cookie)||!nonempty(scope?.tenantId)||!nonempty(scope?.projectId)||(endpoint==='recovery'&&!nonempty(runId)))throw Error('INVALID_REQUEST');
 signal?.throwIfAborted();
 const params=new URLSearchParams({projectId:scope.projectId});
 if(endpoint==='recovery'&&runId)params.set('runId',runId);
 const auth:RequestInit=bearer?{credentials:'omit',headers:{Authorization:'Bearer '+credential}}:{credentials:'same-origin'};
 const response=await fetch('/api/maestro/'+endpoint+'?'+params,{...auth,cache:'no-store',redirect:'error',signal});
 signal?.throwIfAborted();
 if(response.status===401||response.status===403)throw Error('FORBIDDEN');
 if(!response.ok)throw Error('UNAVAILABLE');
 const data:unknown=await response.json();
 signal?.throwIfAborted();
 return data;
}
