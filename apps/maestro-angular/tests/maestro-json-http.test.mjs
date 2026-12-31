import {test} from 'node:test';
import assert from 'node:assert/strict';
import {maestroJsonRequest} from '../.test-build/maestro-json-http.js';
const reply=(body,status=200)=>new Response(JSON.stringify(body),{status});
test('cookie GET uses fixed relative path and no bearer header',async t=>{
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  assert.equal(url,'/api/maestro/context?projectId=a%2Fb');assert.equal(options.method,'GET');assert.equal(options.credentials,'same-origin');assert.equal(options.headers,undefined);
  assert.equal(options.cache,'no-store');assert.equal(options.redirect,'error');return reply({ok:true});
 });
 assert.deepEqual(await maestroJsonRequest('context','cookie',{query:new URLSearchParams({projectId:'a/b'})}),{ok:true});
});
test('anonymous login is POST and omits ambient cookies',async t=>{
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  assert.equal(url,'/api/maestro/login');assert.equal(options.method,'POST');assert.equal(options.credentials,'omit');assert.equal(options.headers.Authorization,undefined);assert.equal(options.headers['Content-Type'],'application/json');assert.deepEqual(JSON.parse(options.body),{assertion:'proof'});return reply({ok:true});
 });
 await maestroJsonRequest('login','anonymous',{assertion:'proof'});
});
test('bearer logout is POST and omits cookies',async t=>{
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  assert.equal(url,'/api/maestro/logout');assert.equal(options.method,'POST');assert.equal(options.credentials,'omit');assert.equal(options.headers.Authorization,'Bearer token');assert.equal(options.body,undefined);return reply({ok:true});
 });
 await maestroJsonRequest('logout',{bearer:'token'});
});
test('invalid route, mode and payload rejected before any fetch',async t=>{
 const mock=t.mock.method(globalThis,'fetch',async()=>assert.fail('unexpected fetch'));
 for(const [endpoint,auth,options] of [['https://foreign.example','cookie',{}],['dashboard','anonymous',{}],['login',{bearer:'token'},{assertion:'proof'}],['logout','cookie',{assertion:'proof'}],['login','cookie',{}],['logout','cookie',{query:new URLSearchParams({x:'y'})}],['context',{bearer:'token',cookie:true},{}]])
  await assert.rejects(maestroJsonRequest(endpoint,auth,options),/INVALID_REQUEST/);
 assert.equal(mock.mock.callCount(),0);
});
test('adapter-specific HTTP failure does not decode failed body',async t=>{
 t.mock.method(globalThis,'fetch',async()=>({ok:false,status:401,json:async()=>assert.fail('unexpected decode')}));
 await assert.rejects(maestroJsonRequest('logout','cookie',{errorForStatus:()=> 'LOGOUT_UNCONFIRMED'}),/LOGOUT_UNCONFIRMED/);
});
test('abort during JSON decoding discards result',async t=>{
 const controller=new AbortController();t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>{controller.abort();return {ok:true};}}));
 await assert.rejects(maestroJsonRequest('dashboard','cookie',{signal:controller.signal}),{name:'AbortError'});
});
