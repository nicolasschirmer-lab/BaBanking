// Server-side adapter only. Never bundle into the browser.
import {createPortfolioClient} from '../src/core/portfolio-client.js';
const clients=new Set(['ba','maestro','atlas']);
const MAX=9_000_000;
export function createServiceClient({client,workspaceId,origin,token,timeoutMs=5000,baselineAnchor}={}){
 if(!clients.has(client)||typeof origin!=='string'||!/^http:\/\/127\.0\.0\.1:[1-9][0-9]{0,4}$/.test(origin)||Number(origin.split(':').at(-1))>65535||typeof token!=='string'||!/^[A-Za-z0-9_-]{43,128}$/.test(token)||!Number.isInteger(timeoutMs)||timeoutMs<100||timeoutMs>30000)throw Error('Configuration de recette invalide.');
 return createPortfolioClient({workspaceId,baselineAnchor,async request({method,path,headers}){
  if(method!=='GET'||path!=='/v1/portfolio')throw Error('Opération non autorisée.');
  const r=await fetch(origin+path,{method,headers:{...headers,Authorization:'Bearer '+token,Accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(timeoutMs)});
  const etag=r.headers.get('etag');
  if(r.status!==200){await r.body?.cancel();return {status:r.status,etag};}
  if(!/^application\/json(?:;|$)/i.test(r.headers.get('content-type')||'')){await r.body?.cancel();throw Error('Type de réponse invalide.');}
  const reader=r.body.getReader(), chunks=[];let total=0;
  try{
   while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>MAX){await reader.cancel();throw Error('Réponse trop volumineuse.');}chunks.push(value);}
  }finally{reader.releaseLock();}
  return {status:r.status,etag,body:JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks,total)))};
 }});
}
