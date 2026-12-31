import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openSecurityRuntime} from '../src/core/maestro-security-runtime.js';
test('security runtime integrates identity, grants, audit and session revocation',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-security-'));
 const identity={issuer:'trusted',subject:'u'},user={...identity,id:'u',tenantId:'t'};
 const grant={userId:'u',tenantId:'t',projectId:'p',action:'dashboard:read'};
 const runtime=openSecurityRuntime({filename:join(dir,'db'),authorizeAdmin:x=>x.actor==='admin'&&x.tenantId==='t',verifyIdentity:async a=>a==='verified'?identity:null,listTaskScopes:async()=>[],orchestrator:{status:async()=>assert.fail('unexpected task')}});
 try{
 runtime.registerUser('admin',user);
 const {token}=await runtime.login('verified'),args={credential:token,projectId:'p'};
 await assert.rejects(runtime.readDashboard(args),/FORBIDDEN/);
 runtime.grant('admin',grant);
 assert.equal((await runtime.readDashboard(args)).totalTasks,0);
 assert.equal(runtime.auditHistory('admin',grant).length,1);
 runtime.revokeGrant('admin',grant);await assert.rejects(runtime.readDashboard(args),/FORBIDDEN/);
 runtime.grant('admin',grant);runtime.setUserActive('admin',identity,false);runtime.setUserActive('admin',identity,true);
 await assert.rejects(runtime.readDashboard(args),/UNAUTHENTICATED/);
 const fresh=await runtime.login('verified');assert.equal((await runtime.readDashboard({...args,credential:fresh.token})).totalTasks,0);
 runtime.logout(fresh.token);await assert.rejects(runtime.readDashboard({...args,credential:fresh.token}),/UNAUTHENTICATED/);
 }finally{runtime.close();rmSync(dir,{recursive:true,force:true});}
});

test('runtime shutdown is idempotent and rejects subsequent operations',()=>{const dir=mkdtempSync(join(tmpdir(),'maestro-close-'));try{const r=openSecurityRuntime({filename:join(dir,'db'),authorizeAdmin:()=>true,verifyIdentity:async()=>null,listTaskScopes:async()=>[],orchestrator:{status:async()=>null}});r.close();r.close();for(const f of [r.login,r.logout,r.registerUser,r.setUserActive,r.grant,r.revokeGrant,r.auditHistory,r.readDashboard])assert.throws(()=>f(),/SECURITY_RUNTIME_CLOSED/);}finally{rmSync(dir,{recursive:true,force:true});}});
