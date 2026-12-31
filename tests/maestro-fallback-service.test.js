import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openSecurityRuntime} from '../src/core/maestro-security-runtime.js';
import {createFallbackService} from '../src/core/maestro-fallback-service.js';
test('authenticated service requires execution grant and preserves scoped durable result',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'fallback-service-'));
 const identity={issuer:'trusted',subject:'u'},scope={tenantId:'t',projectId:'p',runId:'r'};
 const security=openSecurityRuntime({filename:join(dir,'security'),authorizeAdmin:()=>true,verifyIdentity:async()=>identity,listTaskScopes:async()=>[],orchestrator:{status:async()=>null}});
 let calls=0;
 try{
 security.registerUser('admin',{...identity,id:'u',tenantId:'t'});
 const {token:credential}=await security.login('verified');
 const service=createFallbackService({security,filename:join(dir,'fallback'),loadWork:()=>({items:[{id:'a',authorized:true,ready:true,dependencies:[]}],blockers:[],now:1}),resolveTask:task=>({...task,itemId:task.id,runId:'circuit'}),circuit:{step:s=>{calls++;return {...s,state:'closed',decision:{approved:true,decisionHash:'a'.repeat(64)}};},get:()=>null}});
 const args={credential,scope,action:'plan'},grant={userId:'u',tenantId:'t',projectId:'p'};
 await assert.rejects(service.executeFallback(args),/FORBIDDEN/);
 security.grant('admin',{...grant,action:'fallback:plan'});
 await assert.rejects(service.executeFallback(args),/FORBIDDEN/);
 assert.equal(calls,0);
 security.grant('admin',{...grant,action:'fallback:execute'});
 assert.equal((await service.executeFallback(args)).status,'completed');
 assert.equal((await service.executeFallback(args)).status,'no-accessible-work');
 assert.equal(calls,1);
 await assert.rejects(service.executeFallback({...args,scope:{...scope,tenantId:'foreign'}}),/FORBIDDEN/);
 security.logout(credential);await assert.rejects(service.executeFallback(args),/UNAUTHENTICATED/);
 }finally{security.close();rmSync(dir,{recursive:true,force:true});}
});
