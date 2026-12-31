export function createSessionHttpHandler({login,logout}){
 if(typeof login!=='function'||typeof logout!=='function')throw Error('INVALID_SESSION_HTTP');
 const reply=(status,data)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json','cache-control':'no-store','x-content-type-options':'nosniff'}});
 return async request=>{
  const path=new URL(request.url).pathname;
  if(!['/api/maestro/login','/api/maestro/logout'].includes(path))return reply(404,{error:'NOT_FOUND'});
  if(request.method!=='POST')return reply(405,{error:'METHOD_NOT_ALLOWED'});
  try{
   if(path.endsWith('/logout')){
    const match=/^Bearer ([a-f0-9]{64})$/.exec(request.headers.get('authorization')||'');
    if(!match)return reply(401,{error:'UNAUTHENTICATED'});
    await logout(match[1]);return reply(200,{ok:true});
   }
   if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type')||''))return reply(415,{error:'UNSUPPORTED_MEDIA_TYPE'});
   const reader=request.body?.getReader();if(!reader)return reply(400,{error:'INVALID_REQUEST'});
   const chunks=[];let size=0;
   try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>32768){await reader.cancel();return reply(413,{error:'PAYLOAD_TOO_LARGE'});}chunks.push(value);}}finally{reader.releaseLock();}
   let body;try{body=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)));}catch{return reply(400,{error:'INVALID_REQUEST'});}
   if(typeof body?.assertion!=='string'||!body.assertion.trim()||body.assertion.length>16384)return reply(400,{error:'INVALID_REQUEST'});
   const session=await login(body.assertion);return reply(200,session);
  }catch(e){return e?.message==='UNAUTHENTICATED'?reply(401,{error:'UNAUTHENTICATED'}):reply(500,{error:'INTERNAL_ERROR'});}
 };
}
