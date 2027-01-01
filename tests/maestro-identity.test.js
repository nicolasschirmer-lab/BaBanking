import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createIdentityService} from '../src/core/maestro-identity.js';
import {createSessionRegistry} from '../src/core/maestro-session.js';
test('identity service issues sessions only for verified active mapped users',async()=>{
 const sessions=createSessionRegistry(),identity={issuer:'trusted',subject:'subject'},user={...identity,id:'u',tenantId:'t',active:true};
 let mapping=user;
 const service=createIdentityService({sessions,verifyIdentity:async a=>a==='valid'?identity:null,findUser:async s=>{assert.deepEqual(s,identity);return mapping;}});
 const result=await service.login('valid');assert.deepEqual(sessions.authenticate(result.token),{id:'u',tenantId:'t'});
 for(const value of [null,{...user,active:false},{...user,issuer:'other'},{...user,subject:'other'},{...user,tenantId:''}]){
 mapping=value;await assert.rejects(service.login('valid'),/UNAUTHENTICATED/);
 }
 for(const assertion of ['',null,'invalid','x'.repeat(16385)])await assert.rejects(service.login(assertion),/UNAUTHENTICATED/);
});

test('verified identity is fixed before asynchronous mapping',async()=>{
 const sessions=createSessionRegistry(),identity={issuer:'trusted',subject:'subject'};
 const service=createIdentityService({sessions,verifyIdentity:async()=>identity,findUser:async s=>{
  assert.deepEqual(s,{issuer:'trusted',subject:'subject'});
  identity.subject='other';
  return {issuer:'trusted',subject:'other',id:'other',tenantId:'other',active:true};
 }});
 await assert.rejects(service.login('valid'),/UNAUTHENTICATED/);
});
