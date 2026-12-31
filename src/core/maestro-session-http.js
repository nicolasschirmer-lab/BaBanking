import {sessionCookie,clearSessionCookie,readSessionCookie,allowSessionMutation} from './maestro-session-cookie.js';
import {auditedReply} from './maestro-http-primitives.js';
export function createSessionHttpHandler({login,logout,onDenied=()=>{},cookieOrigin=null,now=Date.now}){
 if(typeof login!=='function'||typeof logout!=='function')throw Error('INVALID_SESSION_HTTP');
 if(cookieOrigin!==null&&!allowSessionMutation({origin:cookieOrigin,expectedOrigin:cookieOrigin,method:'POST'}))throw Error('INVALID_COOKIE_ORIGIN');
 return async request=>{
  const path=new URL(request.url).pathname;
  const reply=auditedReply(path.endsWith('/logout')?'session:logout':'session:login',onDenied);
  if(!['/api/maestro/login','/api/maestro/logout'].includes(path))return reply(404,{error:'NOT_FOUND'});
  if(request.method!=='POST')return reply(405,{error:'METHOD_NOT_ALLOWED'});
  if(cookieOrigin&&!allowSessionMutation({origin:request.headers.get('origin'),expectedOrigin:cookieOrigin,method:request.method}))return reply(403,{error:'FORBIDDEN'});
  try{
   if(path.endsWith('/logout')){
    const match=/^Bearer ([a-f0-9]{64})$/.exec(request.headers.get('authorization')||'');
    const token=cookieOrigin?readSessionCookie(request.headers.get('cookie')):match?.[1];
    if(!token)return reply(401,{error:'UNAUTHENTICATED'});
    await logout(token);const response=reply(200,{ok:true});
    if(cookieOrigin)response.headers.set('Set-Cookie',clearSessionCookie());return response;
   }
   if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type')||''))return reply(415,{error:'UNSUPPORTED_MEDIA_TYPE'});
   const reader=request.body?.getReader();if(!reader)return reply(400,{error:'INVALID_REQUEST'});
   const chunks=[];let size=0;
   try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>32768){await reader.cancel();return reply(413,{error:'PAYLOAD_TOO_LARGE'});}chunks.push(value);}}finally{reader.releaseLock();}
   let body;try{body=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)));}catch{return reply(400,{error:'INVALID_REQUEST'});}
   if(typeof body?.assertion!=='string'||!body.assertion.trim()||body.assertion.length>16384)return reply(400,{error:'INVALID_REQUEST'});
   const session=await login(body.assertion);
   if(!cookieOrigin)return reply(200,session);
   const token=session?.token,expiresAt=session?.expiresAt;
   const previous=readSessionCookie(request.headers.get('cookie'));
   const cookieForTime=()=>{const time=now();if(!Number.isSafeInteger(time)||time<0||!Number.isSafeInteger(expiresAt))throw Error('INVALID_SESSION_COOKIE');return sessionCookie(token,Math.floor((expiresAt-time)/1000));};
   try{
    let cookie=cookieForTime();
    if(previous){
     if(previous===token)throw Error('SESSION_NOT_ROTATED');
     await logout(previous);
     cookie=cookieForTime();
    }
    const response=reply(200,{expiresAt});response.headers.set('Set-Cookie',cookie);return response;
   }catch(error){
    if(typeof token==='string'&&/^[a-f0-9]{64}$/.test(token)){try{await logout(token);}catch{/* No cookie or token is delivered on failure. */}}
    throw error;
   }
  }catch(e){return e?.message==='UNAUTHENTICATED'?reply(401,{error:'UNAUTHENTICATED'}):reply(500,{error:'INTERNAL_ERROR'});}
 };
}
