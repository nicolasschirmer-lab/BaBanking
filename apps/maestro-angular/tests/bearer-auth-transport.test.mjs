import '@angular/compiler';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {AuthApiService} from '../.test-build/auth-api.service.js';
const token='a'.repeat(64),expiresAt=Date.now()+60000;
const reply=(body,status=200)=>new Response(JSON.stringify(body),{status});
test('legacy login and logout keep contracts without ambient cookies',async t=>{
 const api=new AuthApiService(),calls=[];
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  calls.push(url);assert.equal(options.credentials,'omit');
  if(url.endsWith('/login')){assert.equal(options.headers.Authorization,undefined);return reply({token,expiresAt});}
  assert.equal(options.headers.Authorization,'Bearer '+token);return reply({ok:true});
 });
 assert.deepEqual(await api.login('proof'),{token,expiresAt});await api.logout(token);assert.equal(calls.length,2);
});
test('legacy auth preserves explicit refusal and logout failure messages',async t=>{
 const api=new AuthApiService();t.mock.method(globalThis,'fetch',async()=>reply({},401));
 await assert.rejects(api.login('proof'),/UNAUTHENTICATED/);await assert.rejects(api.logout(token),/LOGOUT_UNCONFIRMED/);
});
