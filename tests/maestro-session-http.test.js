import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSessionHttpHandler} from '../src/core/maestro-session-http.js';
const token='a'.repeat(64);
const request=(path,body,headers={},method='POST')=>new Request('http://localhost/api/maestro/'+path,{method,headers,body});
test('session HTTP login and logout',async()=>{
 let revoked;
 const h=createSessionHttpHandler({login:async a=>{assert.equal(a,'verified');return {token,expiresAt:123};},logout:async t=>{revoked=t;}});
 const r=await h(request('login',JSON.stringify({assertion:'verified'}),{'content-type':'application/json'}));
 assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'no-store');assert.equal((await r.json()).token,token);
 assert.equal((await h(request('logout',undefined,{authorization:'Bearer '+token}))).status,200);assert.equal(revoked,token);
});
test('session HTTP rejects invalid requests without calling identity',async()=>{
 const h=createSessionHttpHandler({login:()=>assert.fail('unexpected login'),logout:()=>assert.fail('unexpected logout')});
 for(const [req,status] of [[request('unknown'),404],[request('login',undefined,{},'GET'),405],[request('login','{}'),415],[request('login','{',{'content-type':'application/json'}),400],[request('login','{}',{'content-type':'application/json'}),400],[request('login','x'.repeat(32769),{'content-type':'application/json'}),413],[request('logout'),401]])assert.equal((await h(req)).status,status);
});
test('session HTTP sanitizes identity failures',async()=>{
 for(const [message,status] of [['UNAUTHENTICATED',401],['private secret',500]]){
 const h=createSessionHttpHandler({login:()=>{throw Error(message);},logout:()=>{}});
 const r=await h(request('login','{"assertion":"x"}',{'content-type':'application/json'}));assert.equal(r.status,status);assert.ok(!(await r.text()).includes('private secret'));
 }
});
