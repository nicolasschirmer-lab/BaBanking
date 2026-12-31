import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cookieSessionRequest} from '../.test-build/cookie-session-transport.js';
const expiresAt=Date.now()+60000;
const reply=(body,status=200)=>new Response(JSON.stringify(body),{status});
test('login uses same-origin cookie transport without bearer header',async t=>{t.mock.method(globalThis,'fetch',async(url,options)=>{assert.equal(url,'/api/maestro/login');assert.equal(options.credentials,'same-origin');assert.equal(options.redirect,'error');assert.equal(options.cache,'no-store');assert.equal(options.method,'POST');assert.equal(options.headers.Authorization,undefined);assert.deepEqual(JSON.parse(options.body),{assertion:'proof'});return reply({expiresAt});});assert.deepEqual(await cookieSessionRequest('login','proof'),{expiresAt});});
test('logout sends no token or assertion',async t=>{t.mock.method(globalThis,'fetch',async(url,options)=>{assert.equal(url,'/api/maestro/logout');assert.equal(options.body,undefined);assert.equal(options.credentials,'same-origin');return reply({ok:true});});assert.deepEqual(await cookieSessionRequest('logout'),{ok:true});});
test('reject token exposure and invalid expiry',async t=>{for(const body of [{token:'secret',expiresAt},{expiresAt:0},{expiresAt:Date.now()+7200000},{}]){const mock=t.mock.method(globalThis,'fetch',async()=>reply(body));await assert.rejects(cookieSessionRequest('login','proof'),/INVALID_RESPONSE/);mock.mock.restore();}});
test('reject forbidden and unavailable responses',async t=>{for(const [status,error] of [[401,/FORBIDDEN/],[403,/FORBIDDEN/],[503,/UNAVAILABLE/]]){const mock=t.mock.method(globalThis,'fetch',async()=>reply({},status));await assert.rejects(cookieSessionRequest('logout'),error);mock.mock.restore();}});
test('invalid input and pre-abort avoid network',async t=>{const mock=t.mock.method(globalThis,'fetch',async()=>{throw Error('unexpected');});await assert.rejects(cookieSessionRequest('login',''),/INVALID_REQUEST/);const controller=new AbortController();controller.abort();await assert.rejects(cookieSessionRequest('logout',undefined,controller.signal));assert.equal(mock.mock.callCount(),0);});
test('reject response after cancellation',async t=>{const controller=new AbortController();t.mock.method(globalThis,'fetch',async()=>{controller.abort();return reply({ok:true});});await assert.rejects(cookieSessionRequest('logout',undefined,controller.signal));});

test('cookie session rejects unexpected extra fields, including nested secrets',async t=>{
 for(const [endpoint,body] of [['login',{expiresAt,extra:{token:'secret'}}],['logout',{ok:true,debug:'extra'}]]){
  const mock=t.mock.method(globalThis,'fetch',async()=>reply(body));
  await assert.rejects(cookieSessionRequest(endpoint,endpoint==='login'?'proof':undefined),/INVALID_RESPONSE/);mock.mock.restore();
 }
});
