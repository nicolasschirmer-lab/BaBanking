import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openUserStore} from '../src/core/maestro-user-store.js';
import {createSessionRegistry} from '../src/core/maestro-session.js';
import {createIdentityService} from '../src/core/maestro-identity.js';
test('disabled account cannot authenticate or reuse an invalidated session',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-identity-'));
 const users=openUserStore({filename:join(dir,'db'),authorize:x=>x.actor==='admin'});
 const identity={issuer:'trusted',subject:'subject'},u={...identity,id:'u',tenantId:'t'};
 try{
 users.register('admin',u);
 const sessions=createSessionRegistry({isActive:users.isActive});
 const service=createIdentityService({sessions,findUser:users.findUser,verifyIdentity:async a=>a==='verified'?identity:null});
 const {token}=await service.login('verified');
 assert.deepEqual(sessions.authenticate(token),{id:'u',tenantId:'t'});
 users.setActive('admin',identity,false);
 assert.equal(sessions.authenticate(token),null);
 await assert.rejects(service.login('verified'),/UNAUTHENTICATED/);
 users.setActive('admin',identity,true);
 assert.equal(sessions.authenticate(token),null);
 const fresh=await service.login('verified');assert.notEqual(fresh.token,token);assert.ok(sessions.authenticate(fresh.token));
 }finally{users.close();rmSync(dir,{recursive:true,force:true});}
});
