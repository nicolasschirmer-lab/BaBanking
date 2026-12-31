import {auditedReply,readProjectId} from './maestro-http-primitives.js';
import {validSecurityIdentifier} from './maestro-security-policy.js';
export function createProjectContextHttpHandler({resolveProjectContext,onDenied=()=>{}}){
 if(typeof resolveProjectContext!=='function')throw Error('INVALID_CONTEXT_HANDLER');
 return async request=>{
  const url=new URL(request.url),reply=auditedReply('context:read',onDenied);
  if(url.pathname!=='/api/maestro/context')return reply(404,{error:'NOT_FOUND'});
  if(request.method!=='GET')return reply(405,{error:'METHOD_NOT_ALLOWED'});
  const credential=/^Bearer ([a-f0-9]{64})$/.exec(request.headers.get('authorization')||'')?.[1];
  if(!credential)return reply(401,{error:'UNAUTHENTICATED'});
  const projectId=readProjectId(url);
  if(!projectId||url.searchParams.size!==1)return reply(400,{error:'INVALID_PROJECT'});
  try{
   const scope=await resolveProjectContext({credential,projectId});
   if(!scope||!validSecurityIdentifier(scope.tenantId)||scope.projectId!==projectId)throw Error('INVALID_CONTEXT');
   return reply(200,{tenantId:scope.tenantId,projectId});
  }catch(error){
   if(error?.message==='UNAUTHENTICATED')return reply(401,{error:'UNAUTHENTICATED'});
   if(error?.message==='FORBIDDEN')return reply(403,{error:'FORBIDDEN'});
   if(error?.message==='INVALID_PROJECT')return reply(400,{error:'INVALID_PROJECT'});
   return reply(500,{error:'INTERNAL_ERROR'});
  }
 };
}
