import {createServer} from 'node:http';
import {createDashboardHttpHandler} from './maestro-dashboard-http.js';
export function createDashboardServer({readDashboard}){
 const handle=createDashboardHttpHandler({readDashboard});
 return createServer({maxHeaderSize:8192,requestTimeout:10000,headersTimeout:5000},async(req,res)=>{
  try{
   if(typeof req.url!=='string'||!req.url.startsWith('/')||req.url.startsWith('//'))throw Error('INVALID_URL');
   const headers=new Headers();
   if(typeof req.headers.authorization==='string')headers.set('Authorization',req.headers.authorization);
   const response=await handle(new Request('http://localhost'+req.url,{method:req.method,headers}));
   res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));
  }catch{
   if(!res.headersSent)res.writeHead(500,{'Content-Type':'application/json','Cache-Control':'no-store'});
   res.end('{"error":"DASHBOARD_UNAVAILABLE"}');
  }
 });
}
