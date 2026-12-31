import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createDashboardServer} from '../src/core/maestro-dashboard-server.js';
import {createDashboardGateway} from '../src/core/maestro-dashboard-gateway.js';
test('dashboard server serves authorized requests over loopback HTTP',async()=>{
 const readDashboard=createDashboardGateway({authenticate:async c=>c==='fixture'?{id:'u',tenantId:'t'}:null,authorize:async x=>x.projectId==='p',listTaskScopes:async()=>[],orchestrator:{status:async()=>assert.fail('unexpected task')}});
 const server=createDashboardServer({readDashboard});
 server.listen(0,'127.0.0.1');await once(server,'listening');
 try{
 const url='http://127.0.0.1:'+server.address().port+'/api/maestro/dashboard';
 const headers={Authorization:'Bearer fixture'};
 const ok=await fetch(url+'?projectId=p',{headers});assert.equal(ok.status,200);assert.equal(ok.headers.get('cache-control'),'no-store');assert.equal((await ok.json()).totalTasks,0);
 const denied=await fetch(url+'?projectId=other',{headers});assert.equal(denied.status,403);
 const missing=await fetch(url+'?projectId=p');assert.equal(missing.status,401);
 const post=await fetch(url+'?projectId=p',{headers,method:'POST'});assert.equal(post.status,405);
 }finally{await new Promise((resolve,reject)=>server.close(e=>e?reject(e):resolve()));}
});
