import {createHash,timingSafeEqual} from 'node:crypto';
export function createAgentMissionHandler({store,token,authorize=()=>false}){
 if(!store||typeof token!=='string'||token.length<32||/\s/.test(token)||typeof authorize!=='function')throw Error('INVALID_AGENT_HTTP_CONFIG');
 const digest=v=>createHash('sha256').update(v).digest(),expected=digest('Bearer '+token);
 return async function handle(req,res){
 const send=(status,body)=>{res.writeHead(status,{'Cache-Control':'no-store','Content-Type':'application/json','X-Content-Type-Options':'nosniff'});res.end(body===undefined?undefined:JSON.stringify(body));};
 try{
 if(!['/submit','/lookup'].includes(req.url))return send(404,{error:'NOT_FOUND'});
 if(req.method!=='POST')return send(405,{error:'METHOD_NOT_ALLOWED'});
 if(typeof req.headers.authorization!=='string'||!timingSafeEqual(digest(req.headers.authorization),expected))return send(401,{error:'UNAUTHORIZED'});
 if(req.headers['content-type']?.split(';')[0]!=='application/json')return send(415,{error:'UNSUPPORTED_MEDIA_TYPE'});
 const chunks=[];let size=0;
 for await(const chunk of req){size+=chunk.length;if(size>16384){send(413,{error:'BODY_TOO_LARGE'});return;}chunks.push(chunk);}
 let claim;try{claim=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)));}catch{return send(400,{error:'INVALID_JSON'});}
 if(!claim||typeof claim!=='object'||Array.isArray(claim))return send(400,{error:'INVALID_MISSION'});
 const operation=req.url==='/submit'?'submit':'lookup';
 if(await authorize({operation,claim})!==true)return send(403,{error:'FORBIDDEN'});
 if(operation==='submit'){store.reserve(claim);return send(202);}
 const result=store.lookup(claim);if(await authorize({operation,claim})!==true)return send(403,{error:'FORBIDDEN'});return result?.state==='completed'&&result.evidence?send(200,result.evidence):send(204);
 }catch(e){if(res.headersSent){res.end();return;}const code=e?.message;return code==='FORBIDDEN'?send(403,{error:'FORBIDDEN'}):code==='INVALID_MISSION'?send(400,{error:'INVALID_MISSION'}):send(500,{error:'INTERNAL_ERROR'});}
 };
}
