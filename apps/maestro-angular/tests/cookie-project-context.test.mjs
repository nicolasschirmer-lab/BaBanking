import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resolveCookieProjectContext} from '../.test-build/cookie-project-context.js';
const reply=(body,status=200)=>new Response(JSON.stringify(body),{status});
test('context uses cookie only and returns server-authorized tenant',async t=>{
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  assert.equal(url,'/api/maestro/context?projectId=p+%26+x');assert.equal(options.credentials,'same-origin');assert.equal(options.headers,undefined);
  assert.equal(options.cache,'no-store');assert.equal(options.redirect,'error');
  return reply({tenantId:'tenant',projectId:'p & x'});
 });
 assert.deepEqual(await resolveCookieProjectContext('p & x'),{tenantId:'tenant',projectId:'p & x'});
});
test('context rejects mismatched scope, empty tenant and any extra field',async t=>{
 for(const value of [{tenantId:'t',projectId:'other'},{tenantId:' ',projectId:'p'},{tenantId:'t',projectId:'p',token:'secret'}]){
  const mock=t.mock.method(globalThis,'fetch',async()=>reply(value));
  await assert.rejects(resolveCookieProjectContext('p'),/SCOPE/);mock.mock.restore();
 }
});
test('context denies refused or unavailable reads without fallback',async t=>{
 for(const [status,error] of [[401,/FORBIDDEN/],[403,/FORBIDDEN/],[503,/UNAVAILABLE/]]){
  const mock=t.mock.method(globalThis,'fetch',async()=>reply({},status));
  await assert.rejects(resolveCookieProjectContext('p'),error);assert.equal(mock.mock.callCount(),1);mock.mock.restore();
 }
});
test('context avoids fetch on invalid input or pre-abort',async t=>{
 const mock=t.mock.method(globalThis,'fetch',async()=>assert.fail('unexpected fetch'));
 await assert.rejects(resolveCookieProjectContext(' '),/INVALID_PROJECT/);
 const controller=new AbortController();controller.abort();await assert.rejects(resolveCookieProjectContext('p',controller.signal),{name:'AbortError'});
 assert.equal(mock.mock.callCount(),0);
});
test('context rejects response arriving after cancellation',async t=>{
 const controller=new AbortController();
 t.mock.method(globalThis,'fetch',async()=>{controller.abort();return reply({tenantId:'t',projectId:'p'});});
 await assert.rejects(resolveCookieProjectContext('p',controller.signal),{name:'AbortError'});
});
