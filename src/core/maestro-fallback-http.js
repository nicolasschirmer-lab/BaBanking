import {auditedReply,readProjectId} from './maestro-http-primitives.js';
const valid=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(x);
export function createFallbackHttpHandler({resolveScope,execute,onDenied=()=>{}}={}){
 if(typeof resolveScope!=='function'||typeof execute!=='function')throw Error('INVALID_HANDLER');
 return async request=>{
 const url=new URL(request.url),action=url.pathname==='/api/maestro/fallback/step'?'plan':url.pathname==='/api/maestro/fallback/reconcile'?'reconcile':url.pathname==='/api/maestro/fallback/continue'?'continue':null;
 const reply=auditedReply('fallback:'+ (action??'unknown'),onDenied);
 if(!action)return reply(404,{error:'NOT_FOUND'});
 if(request.method!=='POST')return reply(405,{error:'METHOD_NOT_ALLOWED'});
 const auth=request.headers.get('Authorization')??'';
 if(!/^Bearer [^\s]{1,4096}$/.test(auth))return reply(401,{error:'UNAUTHENTICATED'});
 const projectId=readProjectId(url),runs=url.searchParams.getAll('runId'),runId=runs[0];
 if(!valid(projectId)||runs.length!==1||!valid(runId))return reply(400,{error:'INVALID_SCOPE'});
 try{
 const credential=auth.slice(7),args={credential,projectId,runId,action};
 const scope=await resolveScope(args);
 if(!valid(scope?.tenantId)||scope.projectId!==projectId||scope.runId!==runId)throw Error('FORBIDDEN');
 const result=await execute({credential,scope,action});
 const current=await resolveScope(args);
 if(current?.tenantId!==scope.tenantId||current.projectId!==projectId||current.runId!==runId)throw Error('FORBIDDEN');
 const statuses=['completed','failed','reconciliation-required','nothing-pending','no-accessible-work','budget-exhausted'];
 if(!statuses.includes(result?.status))throw Error('INVALID_STATUS');
 return reply(200,{status:result.status});
 }catch(e){if(e?.message==='UNAUTHENTICATED')return reply(401,{error:'UNAUTHENTICATED'});if(e?.message==='FORBIDDEN')return reply(403,{error:'FORBIDDEN'});return reply(500,{error:'FALLBACK_UNAVAILABLE'});}
 };
}
