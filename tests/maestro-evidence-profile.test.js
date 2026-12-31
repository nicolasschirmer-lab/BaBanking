import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync} from 'node:crypto';
import {createEvidenceSigner} from '../src/core/maestro-agent-evidence-signature.js';
import {createClassicalEvidenceProfile} from '../src/core/maestro-evidence-profile.js';
function fixture(){
 const {privateKey,publicKey}=generateKeyPairSync('ed25519');
 const sign=createEvidenceSigner({agent:'architecte',privateKey:privateKey.export({type:'pkcs8',format:'pem'})});
 const policy=createClassicalEvidenceProfile({publicKeys:{architecte:publicKey.export({type:'spki',format:'pem'})}});
 const scope={agent:'architecte',tenantId:'t',projectId:'p',anomalyId:'a',expectedVersion:1,operation:'repair',actor:'actor',idempotencyKey:JSON.stringify(['t','p','a',1,'repair'])};
 const evidence={...scope,receipt:'sha256:example',outcome:'success',at:'2026-12-31T12:00:00Z'};
 evidence.signature=sign(evidence);
 return {policy,scope,envelope:{profile:'ed25519-v1',evidence}};
}
test('real Ed25519 evidence accepted for exact scope',async()=>{const f=fixture();assert.equal(await f.policy.verify(f.envelope,f.scope),true)});
test('tampered signed receipt rejected',async()=>{const f=fixture();f.envelope.evidence.receipt='altered';assert.equal(await f.policy.verify(f.envelope,f.scope),false)});
test('valid signature rejected for foreign scope',async()=>{const f=fixture();for(const change of [{tenantId:'other'},{projectId:'other'},{actor:'other'},{expectedVersion:2},{operation:'qualify'}])assert.equal(await f.policy.verify(f.envelope,{...f.scope,...change}),false)});
test('wrong profile and wrong key rejected',async()=>{const f=fixture(),g=fixture();assert.equal(await f.policy.verify({...f.envelope,profile:'hybrid-v2'},f.scope),false);assert.equal(await g.policy.verify(f.envelope,f.scope),false)});
