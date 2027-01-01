import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openMaestroApplication} from '../src/core/maestro-application-runtime.js';
test('supervision HTTP separates read and control, rejects foreign scopes and revoked grants',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-supervision-')),filename=join(dir,'db');
 const app=openMaestroApplication({filename,authorizeAdmin:()=>true,authorizeEngine:()=>false,verifyIdentity:async()=>({issuer:'trusted',subject:'u'}),token:'fixture',repository:'owner/repo',ref:'feature/maestro',anomalyAutomation:{scope:{tenantId:'t',projectId:'p'},authorize:()=>true,agents:{},schedule:()=>1,cancel:()=>{}}});
 try{
 app.security.registerUser('admin',{issuer:'trusted',subject:'u',id:'u',tenantId:'t'});
 app.server.listen(0,'127.0.0.1');await once(app.server,'listening');
 const base='http://127.0.0.1:'+app.server.address().port+'/api/maestro/';
 const login=await fetch(base+'login',{method:'POST',headers:{'content-type':'application/json'},body:'{"assertion":"fixture"}'});
 assert.equal(login.status,200);const {token}=await login.json(),headers={authorization:'Bearer '+token};
 const call=(path='',method='GET',project='p')=>fetch(base+'supervision'+path+'?projectId='+project,{method,headers});
 assert.equal((await fetch(base+'supervision?projectId=p')).status,401);
 assert.equal((await call()).status,403);
 const grant={userId:'u',tenantId:'t',projectId:'p',action:'supervision:read'};
 app.security.grant('admin',grant);
 const read=await call();assert.equal(read.status,200);assert.equal(read.headers.get('cache-control'),'no-store');assert.equal((await read.json()).status.active,false);
 assert.equal((await call('/start','POST')).status,403);
 assert.equal((await call('/start')).status,405);
 assert.equal((await call('','GET','other')).status,403);
 const control={...grant,action:'supervision:control'};app.security.grant('admin',control);
 const start=await call('/start','POST');assert.equal(start.status,200);assert.equal((await start.json()).status.active,true);
 assert.equal((await (await call('/start','POST')).json()).changed,false);
 app.security.revokeGrant('admin',control);assert.equal((await call('/stop','POST')).status,403);
 app.security.grant('admin',control);assert.equal((await (await call('/stop','POST')).json()).status.active,false);
 app.security.revokeGrant('admin',grant);assert.equal((await call()).status,403);
 }finally{if(app.automation.status().active)app.automation.stop();await app.close();rmSync(dir,{recursive:true,force:true});}
});
