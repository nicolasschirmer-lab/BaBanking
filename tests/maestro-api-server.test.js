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
