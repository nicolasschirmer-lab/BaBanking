import {auditedReply,readProjectId} from './maestro-http-primitives.js';
const validId=v=>typeof v==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(v);
const statuses=new Set(['TERMINAL','READY_FOR_AUTHORIZED_STEP','RECONCILE_WITH_AUTHORIZATION','MANUAL_UNKNOWN_OUTCOME','MANUAL_STALE_CLAIM','MANUAL_RECEIPT_MISMATCH','INVALID']);
// resolveScope must authenticate and authorize the credential for the exact project and run.
export function createRecoveryHttpHandler({resolveScope,readRecovery,onDenied=()=>{}}={}){
 if(typeof resolveScope!=='function'||typeof readRecovery!=='function')throw Error('INVALID_HANDLER');
 return async request=>{
  const reply=auditedReply('recovery:read',onDenied),url=new URL(request.url);
  if(url.pathname!=='/api/maestro/recovery')return reply(404,{error:'NOT_FOUND'});
  if(request.method!=='GET')return reply(405,{error:'METHOD_NOT_ALLOWED'});
  const auth=request.headers.get('Authorization')??'';
  if(!/^Bearer [^\s]{1,4096}$/.test(auth))return reply(401,{error:'UNAUTHENTICATED'});
  const projectId=readProjectId(url),runs=url.searchParams.getAll('runId'),runId=runs[0];
  if(!validId(projectId)||runs.length!==1||!validId(runId))return reply(400,{error:'INVALID_SCOPE'});
  try{
   const args={credential:auth.slice(7),projectId,runId};
   const scope=await resolveScope(args);
   if(!validId(scope?.tenantId)||scope.projectId!==projectId||scope.runId!==runId)throw Error('FORBIDDEN');
   const status=await readRecovery({tenantId:scope.tenantId,projectId,runId});
   const current=await resolveScope(args);
   if(current?.tenantId!==scope.tenantId||current.projectId!==projectId||current.runId!==runId)throw Error('FORBIDDEN');
   if(!statuses.has(status))throw Error('INVALID_STATUS');
   return reply(200,{tenantId:scope.tenantId,projectId,runId,status});
  }catch(e){
   if(e?.message==='UNAUTHENTICATED')return reply(401,{error:'UNAUTHENTICATED'});
   if(e?.message==='FORBIDDEN')return reply(403,{error:'FORBIDDEN'});
   return reply(500,{error:'RECOVERY_UNAVAILABLE'});
  }
 };
}
