export function createAnomalyHttpHandler({readAnomalies,onDenied=()=>{}}){
 if(typeof readAnomalies!=='function')throw Error('INVALID_HANDLER');
 return async function handle(request){
  const reply=(status,data)=>{if(status===401||status===403){try{onDenied({operation:'anomaly:read',status,reason:data.error});}catch{ /* Audit failure must not grant access. */ }}return new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});};
  const url=new URL(request.url);
  if(url.pathname!=='/api/maestro/anomalies')return reply(404,{error:'NOT_FOUND'});
  if(request.method!=='GET')return reply(405,{error:'METHOD_NOT_ALLOWED'});
  const auth=request.headers.get('Authorization')??'';
  if(!/^Bearer [^\s]{1,4096}$/.test(auth))return reply(401,{error:'UNAUTHENTICATED'});
  const projects=url.searchParams.getAll('projectId');
  if(projects.length!==1||!projects[0].trim()||projects[0].length>256)return reply(400,{error:'INVALID_PROJECT'});
  try{return reply(200,await readAnomalies({credential:auth.slice(7),projectId:projects[0]}));}
  catch(e){
   const code=e?.message;
   if(code==='UNAUTHENTICATED')return reply(401,{error:code});
   if(code==='FORBIDDEN')return reply(403,{error:code});
   if(code==='INVALID_PROJECT')return reply(400,{error:code});
   return reply(500,{error:'ANOMALIES_UNAVAILABLE'});
  }
 };
}
