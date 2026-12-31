export interface AuthorizedProjectContext {tenantId:string;projectId:string}
const valid=(value:unknown):value is string=>typeof value==='string'&&value.trim().length>0&&value.length<=256;
// Cookie-only read; tenant identity is derived by the server, not supplied by the UI.
export async function resolveCookieProjectContext(projectId:string,signal?:AbortSignal):Promise<AuthorizedProjectContext>{
 if(!valid(projectId))throw Error('INVALID_PROJECT');
 signal?.throwIfAborted();
 const query=new URLSearchParams({projectId});
 const response=await fetch('/api/maestro/context?'+query,{credentials:'same-origin',cache:'no-store',redirect:'error',signal});
 signal?.throwIfAborted();
 if(response.status===401||response.status===403)throw Error('FORBIDDEN');
 if(!response.ok)throw Error('UNAVAILABLE');
 const value:unknown=await response.json();
 signal?.throwIfAborted();
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length!==2||!('tenantId' in value)||!('projectId' in value)||!valid(value.tenantId)||value.projectId!==projectId)throw Error('SCOPE');
 return {tenantId:value.tenantId,projectId};
}
