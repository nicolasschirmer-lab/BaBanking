// MAE-019 transport, loopback only. No public listener or default authenticator.
import {createServer} from 'node:http';
const path='/v1/atlas/overview';
const validId=v=>typeof v==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,95}$/.test(v);
const central=p=>validId(p?.subjectId)&&p.central===true&&p.mfaVerified===true;
export async function listenAtlasOverview({api,authenticate,port=0}={}){
 if(typeof api?.handle!=='function'||typeof authenticate!=='function'||!Number.isInteger(port)||port<0||port>65535)throw Error('INVALID_ATLAS_HTTP_CONFIG');
 const server=createServer({requestTimeout:10000,headersTimeout:5000},async(req,res)=>{
  const reply=(status,body)=>{
   if(res.destroyed)return;
   res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...(status===405?{Allow:'GET'}:{})});
   res.end(JSON.stringify(body));
  };
  const fail=(status,error)=>reply(status,{version:1,error});
  try{
   if(req.socket.remoteAddress!=='127.0.0.1')return fail(403,'FORBIDDEN');
   if(req.url!==path)return fail(404,'NOT_FOUND');
   if(req.method!=='GET')return fail(405,'METHOD_NOT_ALLOWED');
   if(req.headers['transfer-encoding']||Number(req.headers['content-length']??0)!==0)return fail(400,'INVALID_REQUEST');
   if(req.headersDistinct.authorization?.length!==1)return fail(401,'UNAUTHENTICATED');
   const token=/^Bearer ([A-Za-z0-9_-]{43,128})$/.exec(req.headers.authorization??'')?.[1];
   if(!token)return fail(401,'UNAUTHENTICATED');
   const first=await authenticate(token);
   if(!validId(first?.subjectId))return fail(401,'UNAUTHENTICATED');
   if(!central(first))return fail(403,'FORBIDDEN');
   const subjectId=first.subjectId;
   const result=await api.handle({version:1,method:'GET',path,principal:{subjectId,central:true,mfaVerified:true}});
   // Revalidate the session after async data collection; never return a revoked identity.
   const last=await authenticate(token);
   if(!central(last)||last.subjectId!==subjectId)return fail(403,'AUTHORIZATION_CHANGED');
   if(![200,400,401,403,404,405,500].includes(result?.status)||result.body?.version!==1)return fail(500,'INTERNAL_ERROR');
   reply(result.status,result.body);
  }catch{return fail(500,'INTERNAL_ERROR');}
 });
 server.maxHeadersCount=32;server.maxRequestsPerSocket=100;
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',()=>{server.off('error',reject);resolve();});});
 return Object.freeze({origin:'http://127.0.0.1:'+server.address().port,close:()=>new Promise((resolve,reject)=>server.close(e=>e?reject(e):resolve()))});
}
