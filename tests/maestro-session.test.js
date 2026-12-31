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
