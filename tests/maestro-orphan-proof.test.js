import {test} from 'node:test';
import assert from 'node:assert/strict';
import {verifyOrphanStop} from '../src/core/maestro-orphan-proof.js';
const record={token:'42',workId:'w',agentId:'a',environmentId:'dev',executionId:'e'};
const now=100000;
const proof={...record,state:'STOPPED',audience:'maestro-orphan-resolution',issuer:'runner',externalId:'p',observedAt:now-1000,expiresAt:now+1000};
const fixture=(patch={},overrides={})=>({record,now,envelope:{},verifier:{authenticate:async()=>({...proof,...patch}),confirmFence:async()=>true},...overrides});
test('authenticated fenced stop is candidate only',async()=>assert.equal((await verifyOrphanStop(fixture())).status,'evidence-candidate'));
for(const [name,patch,reason] of [
 ['wrong identity',{executionId:'other'},'identity-unconfirmed'],
 ['wrong audience',{audience:'other'},'invalid-proof'],
 ['running',{state:'RUNNING'},'invalid-proof'],
 ['expired',{expiresAt:now},'stale-proof'],
 ['future observation',{observedAt:now+1},'stale-proof'],
 ['old observation',{observedAt:now-60001},'stale-proof'],
 ['empty issuer',{issuer:''},'invalid-proof']
]) test(name,async()=>assert.deepEqual(await verifyOrphanStop(fixture(patch)),{status:'hold',reason}));
test('authentication failure holds',async()=>assert.equal((await verifyOrphanStop(fixture({}, {verifier:{authenticate:async()=>{throw Error('invalid signature');},confirmFence:async()=>true}}))).reason,'verification-failed'));
test('missing fence holds',async()=>assert.equal((await verifyOrphanStop(fixture({}, {verifier:{authenticate:async()=>proof,confirmFence:async()=>false}}))).reason,'restart-not-fenced'));
test('missing provider holds',async()=>assert.equal((await verifyOrphanStop(fixture({}, {verifier:null}))).reason,'missing-trust-provider'));
test('invalid policy rejected',async()=>assert.rejects(verifyOrphanStop(fixture({}, {maxAgeMs:300001})),TypeError));
