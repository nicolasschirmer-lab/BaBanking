import {createProjectContextHttpHandler} from './maestro-project-context-http.js';
import {createFallbackHttpHandler} from './maestro-fallback-http.js';
import {readSessionCookie,allowSessionMutation} from './maestro-session-cookie.js';
import {createRecoveryHttpHandler} from './maestro-recovery-http.js';
import {createSupervisionHttpHandler} from './maestro-supervision-http.js';
import {randomUUID} from 'node:crypto';
import {createServer} from 'node:http';
import {Readable} from 'node:stream';
import {createSessionHttpHandler} from './maestro-session-http.js';
import {createDashboardHttpHandler} from './maestro-dashboard-http.js';
import {createAnomalyHttpHandler} from './maestro-anomaly-http.js';
export function createMaestroApiServer({login,logout,readDashboard,readAnomalies,readSupervision,controlSupervision,resolveRecoveryScope,readRecovery,resolveFallbackScope,executeFallback,resolveProjectContext,onAccessDenied=()=>{},cookieOrigin=null}){
 const audit=event=>{const record={...event,eventId:randomUUID(),timestamp:new Date().toISOString()};return Promise.resolve(onAccessDenied(record)).catch(()=>{});};
 const session=createSessionHttpHandler({login,logout,onDenied:audit,cookieOrigin}),dashboard=createDashboardHttpHandler({readDashboard,onDenied:audit});
 const context=resolveProjectContext?createProjectContextHttpHandler({resolveProjectContext,onDenied:audit}):null;
 const anomalies=readAnomalies?createAnomalyHttpHandler({readAnomalies,onDenied:audit}):null;
 const recovery=resolveRecoveryScope&&readRecovery?createRecoveryHttpHandler({resolveScope:resolveRecoveryScope,readRecovery,onDenied:audit}):null;
 const supervision=readSupervision&&controlSupervision?createSupervisionHttpHandler({readSupervision,controlSupervision,onDenied:audit}):null;
 const fallback=resolveFallbackScope&&executeFallback?createFallbackHttpHandler({resolveScope:resolveFallbackScope,execute:executeFallback,onDenied:audit}):null;
 return createServer({maxHeaderSize:8192,requestTimeout:10000,headersTimeout:5000},async(req,res)=>{
  try{
   if(typeof req.url!=='string'||!req.url.startsWith('/')||req.url.startsWith('//'))throw Error('INVALID_URL');
   const url=new URL('http://localhost'+req.url),headers=new Headers();
   for(const name of ['authorization','content-type','cookie','origin'])if(typeof req.headers[name]==='string')headers.set(name,req.headers[name]);
   const options={method:req.method,headers};
   const isSession=['/api/maestro/login','/api/maestro/logout'].includes(url.pathname);
   if(cookieOrigin&&!isSession){
    const token=readSessionCookie(headers.get('cookie'));headers.delete('authorization');
    if(token)headers.set('authorization','Bearer '+token);
    if(req.method!=='GET'&&!allowSessionMutation({origin:headers.get('origin'),expectedOrigin:cookieOrigin,method:req.method})){
     await audit({operation:'cookie:mutation',status:403,reason:'FORBIDDEN'});res.writeHead(403,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end('{"error":"FORBIDDEN"}');return;
    }
   }
   if(isSession&&req.method==='POST'&&url.pathname.endsWith('/login')){options.body=Readable.toWeb(req);options.duplex='half';}
   const response=await (isSession?session:url.pathname==='/api/maestro/context'&&context?context:fallback&&['/api/maestro/fallback/step','/api/maestro/fallback/reconcile','/api/maestro/fallback/continue'].includes(url.pathname)?fallback:url.pathname==='/api/maestro/recovery'&&recovery?recovery:supervision&&['/api/maestro/supervision','/api/maestro/supervision/start','/api/maestro/supervision/stop'].includes(url.pathname)?supervision:url.pathname==='/api/maestro/anomalies'&&anomalies?anomalies:dashboard)(new Request(url,options));
   res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));
  }catch{
   if(!res.headersSent)res.writeHead(500,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
   res.end('{"error":"INTERNAL_ERROR"}');
  }
 });
}
