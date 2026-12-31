import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createMaestroApiServer} from '../src/core/maestro-api-server.js';
import {createSessionRegistry} from '../src/core/maestro-session.js';
const origin='https://maestro.example';
test('cookie API rejects foreign project, bearer bypass and foreign mutation',async t=>{
 const sessions=createSessionRegistry();
 const server=createMaestroApiServer({cookieOrigin:origin,login:async()=>sessions.issue({id:'alice',tenantId:'a'}),logout:token=>sessions.revoke(token),readDashboard:async({credential,projectId})=>{const p=sessions.authenticate(credential);if(!p)throw Error('UNAUTHENTICATED');if(projectId!==p.tenantId)throw Error('FORBIDDEN');return {projectId};}});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 t.after(()=>new Promise(resolve=>server.close(resolve)));
 const base='http://127.0.0.1:'+server.address().port+'/api/maestro/';
 const login=await fetch(base+'login',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({assertion:'test-only'})});
 assert.equal(login.status,200);const cookie=login.headers.get('set-cookie').split(';')[0];const token=cookie.split('=')[1];assert.equal((await login.json()).token,undefined);
 assert.equal((await fetch(base+'dashboard?projectId=a',{headers:{cookie}})).status,200);
 assert.equal((await fetch(base+'dashboard?projectId=b',{headers:{cookie}})).status,403);
 assert.equal((await fetch(base+'dashboard?projectId=a',{headers:{authorization:'Bearer '+token}})).status,401);
 assert.equal((await fetch(base+'logout',{method:'POST',headers:{cookie,origin:'https://evil.example'}})).status,403);
 assert.equal((await fetch(base+'logout',{method:'POST',headers:{cookie,origin}})).status,200);
 assert.equal((await fetch(base+'dashboard?projectId=a',{headers:{cookie}})).status,401);
});

test('fallback routes inherit cookie authentication and CSRF protection',async t=>{
 const sessions=createSessionRegistry();let calls=0;
 const server=createMaestroApiServer({cookieOrigin:origin,login:async()=>sessions.issue({id:'alice',tenantId:'a'}),logout:token=>sessions.revoke(token),readDashboard:async()=>({}),resolveFallbackScope:async({credential,projectId,runId})=>{const p=sessions.authenticate(credential);if(!p)throw Error('UNAUTHENTICATED');if(projectId!==p.tenantId)throw Error('FORBIDDEN');return {tenantId:p.tenantId,projectId,runId};},executeFallback:async({action})=>{calls++;return {status:action==='plan'?'completed':'nothing-pending'};}});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));t.after(()=>new Promise(resolve=>server.close(resolve)));
 const base='http://127.0.0.1:'+server.address().port+'/api/maestro/';
 const login=await fetch(base+'login',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({assertion:'test-only'})});
 assert.equal(login.status,200);const cookie=login.headers.get('set-cookie').split(';')[0],token=cookie.split('=')[1];
 const post=(route,headers)=>fetch(base+route,{method:'POST',headers});
 assert.equal((await post('fallback/step?projectId=a&runId=r',{cookie,origin:'https://evil.example'})).status,403);
 assert.equal((await post('fallback/step?projectId=a&runId=r',{cookie})).status,403);
 assert.equal((await post('fallback/step?projectId=a&runId=r',{authorization:'Bearer '+token,origin})).status,401);
 assert.equal((await post('fallback/step?projectId=b&runId=r',{cookie,origin})).status,403);
 assert.equal(calls,0);
 assert.equal((await post('fallback/step?projectId=a&runId=r',{cookie,origin})).status,200);
 assert.equal((await post('fallback/reconcile?projectId=a&runId=r',{cookie,origin})).status,200);
 assert.equal(calls,2);
});
