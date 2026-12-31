import {jsonReply,readProjectId} from './maestro-http-primitives.js';
export function createAnomalyHttpHandler({readAnomalies,onDenied=()=>{}}){
 if(typeof readAnomalies!=='function')throw Error('INVALID_HANDLER');
 return async function handle(request){
  const reply=(status,data)=>{if(status===401||status===403){try{onDenied({operation:'anomaly:read',status,reason:data.error});}catch{ /* Audit failure must not grant access. */ }}return jsonReply(status,data);};
  const url=new URL(request.url);
  if(url.pathname!=='/api/maestro/anomalies')return reply(404,{error:'NOT_FOUND'});
  if(request.method!=='GET')return reply(405,{error:'METHOD_NOT_ALLOWED'});
  const auth=request.headers.get('Authorization')??'';
  if(!/^Bearer [^\s]{1,4096}$/.test(auth))return reply(401,{error:'UNAUTHENTICATED'});
  const projectId=readProjectId(url);
  if(projectId===null)return reply(400,{error:'INVALID_PROJECT'});
  try{return reply(200,await readAnomalies({credential:auth.slice(7),projectId}));}
  catch(e){
   const code=e?.message;
   if(code==='UNAUTHENTICATED')return reply(401,{error:code});
   if(code==='FORBIDDEN')return reply(403,{error:code});
   if(code==='INVALID_PROJECT')return reply(400,{error:code});
   return reply(500,{error:'ANOMALIES_UNAVAILABLE'});
  }
 };
}
