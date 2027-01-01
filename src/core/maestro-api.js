// MAE-010 — local read-only API contract, not an HTTP server.
import {authorize} from './maestro-permissions.js';
import {buildDashboard} from './maestro-dashboard.js';
import {isNonEmptyString as valid} from './validation-primitives.js';
export function createApi({loadDashboard,clock=Date.now}){
 if(typeof loadDashboard!=='function'||typeof clock!=='function')throw Error('Configuration API invalide.');
 return Object.freeze({async handle({version,method,path,principal,grant,projectId}={}){
  const fail=(status,code)=>({status,body:{version:1,error:code}});
  if(version!==1)return fail(400,'UNSUPPORTED_VERSION');
  if(path!=='/v1/dashboard')return fail(404,'NOT_FOUND');
  if(method!=='GET')return fail(405,'METHOD_NOT_ALLOWED');
  if(!valid(principal?.subjectId)||!valid(principal?.tenantId))return fail(401,'UNAUTHENTICATED');
  if(!valid(projectId))return fail(400,'INVALID_PROJECT');
  const scope={tenantId:principal.tenantId,projectId};
  const decision=authorize({grant,request:{...scope,subjectId:principal.subjectId,action:'read',costCents:0},nowMs:clock()});
  if(!decision.allowed)return fail(403,'FORBIDDEN');
  try{
   const data=await loadDashboard(scope);
   return {status:200,body:{version:1,data:buildDashboard({...data,...scope})}};
  }catch{return fail(500,'INTERNAL_ERROR');}
 }});
}

