import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openSecurityRuntime} from '../src/core/maestro-security-runtime.js';
import {createMaestroApiServer} from '../src/core/maestro-api-server.js';
test('real HTTP server integrates login dashboard grants and logout',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-api-'));
 const runtime=openSecurityRuntime({filename:join(dir,'db'),authorizeAdmin:()=>true,verifyIdentity:async a=>a==='verified'?{issuer:'trusted',subject:'u'}:null,listTaskScopes:async()=>[],orchestrator:{status:async()=>assert.fail('unexpected task')}});
 const server=createMaestroApiServer(runtime);
 try{
 runtime.registerUser('admin',{issuer:'trusted',subject:'u',id:'u',tenantId:'t'});
 server.listen(0,'127.0.0.1');await once(server,'listening');
 const base='http://127.0.0.1:'+server.address().port+'/api/maestro/';
 const login=await fetch(base+'login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({assertion:'verified'})});
 assert.equal(login.status,200);const {token}=await login.json();
 const headers={authorization:'Bearer '+token};
 const dashboard=()=>fetch(base+'dashboard?projectId=p',{headers});
 assert.equal((await dashboard()).status,403);
 runtime.grant('admin',{userId:'u',tenantId:'t',projectId:'p',action:'dashboard:read'});
 const r=await dashboard();assert.equal(r.status,200);assert.equal((await r.json()).totalTasks,0);
 assert.equal((await fetch(base+'logout',{method:'POST',headers})).status,200);
 assert.equal((await dashboard()).status,401);
 }finally{if(server.listening)await new Promise(resolve=>server.close(resolve));runtime.close();rmSync(dir,{recursive:true,force:true});}
});

test('real HTTP server routes recovery and rejects unauthorized requests',async()=>{
 const calls=[],denials=[];
 const server=createMaestroApiServer({
 login:async()=>({}),logout:async()=>({}),readDashboard:async()=>assert.fail('unexpected dashboard'),
 resolveRecoveryScope:async({credential,projectId,runId})=>{
  if(credential!=='verified')throw Error('UNAUTHENTICATED');
  if(projectId!=='p'||runId!=='r')throw Error('FORBIDDEN');
  return {tenantId:'t',projectId,runId};
 },
 readRecovery:async scope=>{calls.push(scope);return 'MANUAL_UNKNOWN_OUTCOME';},
 onAccessDenied:event=>denials.push(event)
 });
 try{
 server.listen(0,'127.0.0.1');await once(server,'listening');
 const base='http://127.0.0.1:'+server.address().port+'/api/maestro/recovery?';
 const headers={authorization:'Bearer verified'};
 assert.equal((await fetch(base+'projectId=p&runId=r')).status,401);
 assert.equal((await fetch(base+'projectId=other&runId=r',{headers})).status,403);
 const r=await fetch(base+'projectId=p&runId=r',{headers});
 assert.equal(r.status,200);assert.deepEqual(await r.json(),{tenantId:'t',projectId:'p',runId:'r',status:'MANUAL_UNKNOWN_OUTCOME'});
 assert.deepEqual(calls,[{tenantId:'t',projectId:'p',runId:'r'}]);
 assert.deepEqual(denials.map(e=>e.status),[401,403]);
 }finally{if(server.listening)await new Promise(resolve=>server.close(resolve));}
});

test('recovery HTTP uses persisted users and scoped grants with session logout',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-recovery-api-')),calls=[];
 const runtime=openSecurityRuntime({filename:join(dir,'db'),authorizeAdmin:()=>true,verifyIdentity:async a=>a==='verified'?{issuer:'trusted',subject:'u'}:null,listTaskScopes:async()=>[],orchestrator:{status:async()=>assert.fail('unexpected task')},recoveryCircuit:{recoveryStatus:async scope=>{calls.push(scope);return 'MANUAL_UNKNOWN_OUTCOME';}}});
 const server=createMaestroApiServer(runtime);
 try{
 runtime.registerUser('admin',{issuer:'trusted',subject:'u',id:'u',tenantId:'t'});
 server.listen(0,'127.0.0.1');await once(server,'listening');
 const base='http://127.0.0.1:'+server.address().port+'/api/maestro/';
 const login=await fetch(base+'login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({assertion:'verified'})});
 assert.equal(login.status,200);const {token}=await login.json(),headers={authorization:'Bearer '+token};
 const recovery=(projectId='p')=>fetch(base+'recovery?'+new URLSearchParams({projectId,runId:'r'}),{headers});
 assert.equal((await recovery()).status,403);
 runtime.grant('admin',{userId:'u',tenantId:'t',projectId:'p',action:'anomaly:read'});
 assert.equal((await recovery('other')).status,403);
 const result=await recovery();assert.equal(result.status,200);
 assert.deepEqual(await result.json(),{tenantId:'t',projectId:'p',runId:'r',status:'MANUAL_UNKNOWN_OUTCOME'});
 assert.deepEqual(calls,[{tenantId:'t',projectId:'p',runId:'r'}]);
 assert.equal((await fetch(base+'logout',{method:'POST',headers})).status,200);
 assert.equal((await recovery()).status,401);
 }finally{if(server.listening)await new Promise(resolve=>server.close(resolve));runtime.close();rmSync(dir,{recursive:true,force:true});}
});

test('cookie session rotation on real loopback HTTP invalidates the previous session',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-cookie-rotation-')),origin='https://maestro.example';
 const runtime=openSecurityRuntime({filename:join(dir,'db'),authorizeAdmin:()=>true,verifyIdentity:async()=>({issuer:'trusted',subject:'u'}),listTaskScopes:async()=>[],orchestrator:{status:async()=>assert.fail('unexpected task')}});
 const server=createMaestroApiServer({...runtime,cookieOrigin:origin});
 try{
  runtime.registerUser('admin',{issuer:'trusted',subject:'u',id:'u',tenantId:'t'});
  runtime.grant('admin',{userId:'u',tenantId:'t',projectId:'p',action:'dashboard:read'});
  server.listen(0,'127.0.0.1');await once(server,'listening');
  const base='http://127.0.0.1:'+server.address().port+'/api/maestro/';
  const login=async cookie=>{
   const r=await fetch(base+'login',{method:'POST',headers:{origin,'content-type':'application/json',...(cookie?{cookie}:{})},body:'{"assertion":"verified"}'});
   assert.equal(r.status,200);assert.equal(Object.hasOwn(await r.json(),'token'),false);return r.headers.get('set-cookie').split(';')[0];
  };
  const old=await login(),dashboard=cookie=>fetch(base+'dashboard?projectId=p',{headers:{cookie}});
  assert.equal((await dashboard(old)).status,200);
  const fresh=await login(old);assert.notEqual(fresh,old);assert.equal((await dashboard(old)).status,401);assert.equal((await dashboard(fresh)).status,200);
  assert.equal((await fetch(base+'logout',{method:'POST',headers:{origin:'https://evil.example',cookie:fresh}})).status,403);
  assert.equal((await dashboard(fresh)).status,200);
 }finally{if(server.listening)await new Promise(resolve=>server.close(resolve));runtime.close();rmSync(dir,{recursive:true,force:true});}
});


test('project context is derived from cookie session and current dashboard grant',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-context-')),origin='https://maestro.example';
 const runtime=openSecurityRuntime({filename:join(dir,'db'),authorizeAdmin:()=>true,verifyIdentity:async()=>({issuer:'trusted',subject:'u'}),listTaskScopes:async()=>assert.fail('context must not read tasks'),orchestrator:{status:async()=>assert.fail('context must not read tasks')}});
 const server=createMaestroApiServer({...runtime,cookieOrigin:origin});
 try{
  runtime.registerUser('admin',{issuer:'trusted',subject:'u',id:'u',tenantId:'tenant-a'});
  server.listen(0,'127.0.0.1');await once(server,'listening');
  const base='http://127.0.0.1:'+server.address().port+'/api/maestro/';
  const login=await fetch(base+'login',{method:'POST',headers:{origin,'content-type':'application/json'},body:'{"assertion":"verified"}'});
  assert.equal(login.status,200);assert.equal(Object.hasOwn(await login.json(),'token'),false);
  const cookie=login.headers.get('set-cookie').split(';')[0],headers={cookie};
  const context=(query='projectId=p',h=headers)=>fetch(base+'context?'+query,{headers:h});
  assert.equal((await context('projectId=p',{})).status,401);
  assert.equal((await context('projectId=p',{authorization:'Bearer '+cookie.split('=')[1]})).status,401);
  assert.equal((await context()).status,403);
  const grant={userId:'u',tenantId:'tenant-a',projectId:'p',action:'dashboard:read'};
  runtime.grant('admin',{...grant,tenantId:'tenant-b'});
  assert.equal((await context()).status,403);
  runtime.grant('admin',{...grant,action:'anomaly:read'});
  assert.equal((await context()).status,403);
  runtime.grant('admin',grant);
  const response=await context();assert.equal(response.status,200);
  assert.equal(response.headers.get('cache-control'),'no-store');
  assert.deepEqual(await response.json(),{tenantId:'tenant-a',projectId:'p'});
  assert.equal((await context('projectId=other')).status,403);
  assert.equal((await context('projectId=p&projectId=other')).status,400);
  assert.equal((await context('projectId=p&tenantId=tenant-b')).status,400);
  runtime.revokeGrant('admin',grant);assert.equal((await context()).status,403);
  runtime.grant('admin',grant);
  assert.equal((await fetch(base+'logout',{method:'POST',headers:{origin,cookie}})).status,200);
  assert.equal((await context()).status,401);
 }finally{if(server.listening)await new Promise(resolve=>server.close(resolve));runtime.close();rmSync(dir,{recursive:true,force:true});}
});
