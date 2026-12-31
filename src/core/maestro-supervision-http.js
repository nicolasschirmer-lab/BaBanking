import {auditedReply,readProjectId} from './maestro-http-primitives.js';
export function createSupervisionHttpHandler({readSupervision,controlSupervision,onDenied=()=>{}}){
 return async request=>{
 const url=new URL(request.url),path=url.pathname;
 const command=path==='/api/maestro/supervision/start'?'start':path==='/api/maestro/supervision/stop'?'stop':null;
 const reply=auditedReply('supervision:'+(command??'read'),onDenied);
 if(!command&&path!=='/api/maestro/supervision')return reply(404,{error:'NOT_FOUND'});
 if(request.method!==(command?'POST':'GET'))return reply(405,{error:'METHOD_NOT_ALLOWED'});
 const auth=/^Bearer ([a-f0-9]{64})$/.exec(request.headers.get('authorization')||'');
 if(!auth)return reply(401,{error:'UNAUTHENTICATED'});
 const projectId=readProjectId(url);
 if(projectId===null)return reply(400,{error:'INVALID_PROJECT'});
 try{
 const input={credential:auth[1],projectId};
 return reply(200,await (command?controlSupervision({...input,command}):readSupervision(input)));
 }catch(e){
 if(e?.message==='UNAUTHENTICATED')return reply(401,{error:'UNAUTHENTICATED'});
 if(e?.message==='FORBIDDEN')return reply(403,{error:'FORBIDDEN'});
 return reply(500,{error:'SUPERVISION_UNAVAILABLE'});
 }
 };
}
