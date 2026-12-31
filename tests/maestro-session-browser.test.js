import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createBrowserSession} from '../src/core/maestro-session-browser.js';
const token='a'.repeat(64),response=()=>Response.json({token,expiresAt:2000});
test('browser session login expiry and logout',async()=>{
 let time=1000;const calls=[];
 const s=createBrowserSession({now:()=>time,fetchImpl:async(url,options)=>{calls.push({url,options});return url.endsWith('/login')?response():Response.json({ok:true});}});
 assert.equal(s.credential(),null);await s.login('assertion');assert.equal(s.credential(),token);
 await s.logout();assert.equal(s.credential(),null);assert.equal(calls[1].options.headers.authorization,'Bearer '+token);
 await s.login('assertion');time=2000;assert.equal(s.isAuthenticated(),false);
});
test('browser session rejects invalid responses and clears local state on logout failure',async()=>{
 const s=createBrowserSession({now:()=>1000,fetchImpl:async(url)=>url.endsWith('/login')?response():new Response(null,{status:500})});
 await s.login('x');await assert.rejects(s.logout(),/LOGOUT_UNCONFIRMED/);assert.equal(s.credential(),null);
 for(const [r,error] of [[new Response(null,{status:401}),/UNAUTHENTICATED/],[Response.json({token:'bad',expiresAt:2000}),/INVALID_SESSION/]]){
 const b=createBrowserSession({now:()=>1000,fetchImpl:async()=>r});await assert.rejects(b.login('x'),error);assert.equal(b.credential(),null);
 }
});
test('late login cannot restore session after logout',async()=>{
 let resolve;const s=createBrowserSession({now:()=>1000,fetchImpl:()=>new Promise(r=>{resolve=r;})});
 const pending=s.login('x');await s.logout();resolve(response());await assert.rejects(pending,/SESSION_SUPERSEDED/);assert.equal(s.credential(),null);
});
