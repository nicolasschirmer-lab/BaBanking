export function createSupervisionHttpHandler({readSupervision,controlSupervision}){
 const reply=(status,data)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
 return async request=>{
 const url=new URL(request.url),path=url.pathname;
 const command=path==='/api/maestro/supervision/start'?'start':path==='/api/maestro/supervision/stop'?'stop':null;
 if(!command&&path!=='/api/maestro/supervision')return reply(404,{error:'NOT_FOUND'});
 if(request.method!==(command?'POST':'GET'))return reply(405,{error:'METHOD_NOT_ALLOWED'});
 const auth=/^Bearer ([a-f0-9]{64})$/.exec(request.headers.get('authorization')||'');
 if(!auth)return reply(401,{error:'UNAUTHENTICATED'});
 const projects=url.searchParams.getAll('projectId');
 if(projects.length!==1||!projects[0].trim()||projects[0].length>256)return reply(400,{error:'INVALID_PROJECT'});
 try{
 const input={credential:auth[1],projectId:projects[0]};
 return reply(200,await (command?controlSupervision({...input,command}):readSupervision(input)));
 }catch(e){
 if(e?.message==='UNAUTHENTICATED')return reply(401,{error:'UNAUTHENTICATED'});
 if(e?.message==='FORBIDDEN')return reply(403,{error:'FORBIDDEN'});
 return reply(500,{error:'SUPERVISION_UNAVAILABLE'});
 }
 };
}
