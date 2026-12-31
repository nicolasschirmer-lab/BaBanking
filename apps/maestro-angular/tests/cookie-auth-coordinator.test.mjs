import '@angular/compiler';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CookieAuthCoordinatorService} from '../.test-build/cookie-auth-coordinator.service.js';
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};
const reply=(body,status=200)=>new Response(JSON.stringify(body),{status});
const expiry=()=>Date.now()+60000;
const context=projectId=>({tenantId:'tenant',projectId});
const route=url=>new URL(url,'https://maestro.example').pathname.split('/').at(-1);
test('cookie login resolves context without keeping assertion or token',async t=>{
 const service=new CookieAuthCoordinatorService(),expiresAt=expiry();
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  assert.equal(options.credentials,'same-origin');assert.equal(options.headers?.Authorization,undefined);
  return route(url)==='login'?reply({expiresAt}):route(url)==='context'?reply(context('p')):reply({ok:true});
 });
 await service.login('proof','p');
 assert.deepEqual(service.session(),{...context('p'),expiresAt});assert.equal(service.state(),'active');
 await service.logout();assert.equal(service.session(),null);assert.equal(service.state(),'disconnected');
});
test('context denial triggers logout and never exposes a session',async t=>{
 const operations=[],service=new CookieAuthCoordinatorService();
 t.mock.method(globalThis,'fetch',async url=>{
  const op=route(url);operations.push(op);return op==='login'?reply({expiresAt:expiry()}):op==='context'?reply({},403):reply({ok:true});
 });
 await assert.rejects(service.login('proof','p'),/FORBIDDEN/);
 assert.deepEqual(operations,['login','context','logout']);assert.equal(service.session(),null);assert.equal(service.state(),'disconnected');
});
test('logout is queued behind pending login without restoring obsolete session',async t=>{
 const wait=deferred(),started=deferred(),operations=[],service=new CookieAuthCoordinatorService();
 t.mock.method(globalThis,'fetch',async url=>{
  const op=route(url);operations.push(op);
  if(op==='login'){started.resolve();await wait.promise;return reply({expiresAt:expiry()});}
  return reply({ok:true});
 });
 const pending=service.login('proof','p'),rejected=assert.rejects(pending,/SUPERSEDED/);
 await started.promise;const logout=service.logout();assert.equal(service.session(),null);
 assert.deepEqual(operations,['login']);wait.resolve();await rejected;await logout;
 assert.deepEqual(operations,['login','logout']);assert.equal(service.state(),'disconnected');
});
test('superseding login serializes cookie writes and keeps only latest context',async t=>{
 const wait=deferred(),started=deferred(),ops=[],service=new CookieAuthCoordinatorService();let calls=0;
 t.mock.method(globalThis,'fetch',async url=>{
  const op=route(url);ops.push(op);
  if(op==='login'){if(++calls===1){started.resolve();await wait.promise;}return reply({expiresAt:expiry()});}
  if(op==='context')return reply(context('new'));
  return reply({ok:true});
 });
 const first=service.login('one','old'),rejected=assert.rejects(first,/SUPERSEDED/);
 await started.promise;const second=service.login('two','new');wait.resolve();await rejected;await second;
 assert.deepEqual(ops,['login','login','context']);assert.equal(service.session().projectId,'new');
 await service.logout();
});
test('failed cleanup is unconfirmed, never authenticated',async t=>{
 const service=new CookieAuthCoordinatorService();
 t.mock.method(globalThis,'fetch',async url=>route(url)==='login'?reply({expiresAt:expiry()}):reply({},503));
 await assert.rejects(service.login('proof','p'),/UNAVAILABLE/);
 assert.equal(service.session(),null);assert.equal(service.state(),'unconfirmed');
 await assert.rejects(service.logout(),/UNAVAILABLE/);assert.equal(service.state(),'unconfirmed');
});
test('expiry clears local active context',async t=>{
 t.mock.timers.enable({apis:['Date','setTimeout'],now:100000});
 const service=new CookieAuthCoordinatorService();
 t.mock.method(globalThis,'fetch',async url=>route(url)==='login'?reply({expiresAt:Date.now()+1000}):reply(context('p')));
 await service.login('proof','p');assert.equal(service.state(),'active');
 t.mock.timers.tick(1000);assert.equal(service.session(),null);assert.equal(service.state(),'disconnected');
});
test('invalid input never mutates browser session',async t=>{
 const service=new CookieAuthCoordinatorService();const mock=t.mock.method(globalThis,'fetch',async()=>assert.fail('unexpected fetch'));
 await assert.rejects(service.login('','p'),/INVALID_REQUEST/);
 await assert.rejects(service.login('proof',' '),/INVALID_REQUEST/);
 assert.equal(mock.mock.callCount(),0);assert.equal(service.state(),'disconnected');
});
