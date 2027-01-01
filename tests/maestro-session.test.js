import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSessionRegistry} from '../src/core/maestro-session.js';
test('sessions are opaque, isolated and expire at boundary',()=>{
 let time=1000;const r=createSessionRegistry({now:()=>time,ttlMs:1000});
 const a=r.issue({id:'u',tenantId:'t',secret:'private'}),b=r.issue({id:'v',tenantId:'other'});
 assert.match(a.token,/^[a-f0-9]{64}$/);assert.notEqual(a.token,b.token);
 assert.deepEqual(r.authenticate(a.token),{id:'u',tenantId:'t'});
 assert.equal(r.authenticate('invalid'),null);time=2000;assert.equal(r.authenticate(a.token),null);
});
test('revocation and capacity fail closed',()=>{
 const r=createSessionRegistry({maxSessions:1});const a=r.issue({id:'u',tenantId:'t'});
 assert.throws(()=>r.issue({id:'v',tenantId:'t'}),/SESSION_CAPACITY/);
 assert.equal(r.revoke(a.token),true);assert.equal(r.authenticate(a.token),null);
 assert.equal(r.revoke(a.token),false);assert.ok(r.issue({id:'v',tenantId:'t'}).token);
});
test('session registry rejects invalid configuration and principals',()=>{
 assert.throws(()=>createSessionRegistry({ttlMs:0}),/INVALID_SESSION_CONFIG/);
 assert.throws(()=>createSessionRegistry().issue({id:'u'}),/INVALID_PRINCIPAL/);
});

test('inactive principal cannot receive a session',()=>{const r=createSessionRegistry({isActive:()=>false});assert.throws(()=>r.issue({id:'u',tenantId:'t'}),/UNAUTHENTICATED/);});

test('session issuance cannot be redirected by a mutable principal',()=>{
 const principal={id:'u',tenantId:'t'};
 const r=createSessionRegistry({isActive:()=>{principal.id='other';principal.tenantId='other';return true;}});
 const a=r.issue(principal);
 assert.deepEqual(r.authenticate(a.token),{id:'u',tenantId:'t'});
});

test('expiry and revocation during principal check are honored before authentication returns',()=>{
 let time=1000,phase='issue',token;let r;
 r=createSessionRegistry({now:()=>time,ttlMs:1000,isActive:()=>{if(phase==='expire')time=2000;if(phase==='revoke')r.revoke(token);return true;}});
 token=r.issue({id:'u',tenantId:'t'}).token;phase='expire';
 assert.equal(r.authenticate(token),null);
 time=3000;phase='issue';token=r.issue({id:'u',tenantId:'t'}).token;phase='revoke';
 assert.equal(r.authenticate(token),null);
});

test('invalid clock cannot issue immortal sessions or authenticate existing sessions',()=>{
 let time=1000;
 const r=createSessionRegistry({now:()=>time,ttlMs:1000});
 const a=r.issue({id:'u',tenantId:'t'});
 for(const now of [NaN,Infinity,-1,1.5,undefined]){time=now;assert.throws(()=>r.issue({id:'v',tenantId:'t'}),/INVALID_CLOCK/);assert.throws(()=>r.authenticate(a.token),/INVALID_CLOCK/);}
 time=Number.MAX_SAFE_INTEGER;assert.throws(()=>r.issue({id:'v',tenantId:'t'}),/INVALID_CLOCK/);
});
