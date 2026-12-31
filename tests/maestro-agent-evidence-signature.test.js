import {test} from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync} from 'node:crypto';
import {createEvidenceSigner,createEvidenceVerifier} from '../src/core/maestro-agent-evidence-signature.js';
const pair=()=>{const {privateKey,publicKey}=generateKeyPairSync('ed25519');return {privateKey:privateKey.export({format:'pem',type:'pkcs8'}),publicKey:publicKey.export({format:'pem',type:'spki'})};};
test('agent evidence signature rejects tampering, identity substitution and shared keys',()=>{
 const a=pair(),b=pair(),sign=createEvidenceSigner({agent:'architecte',privateKey:a.privateKey}),verify=createEvidenceVerifier({publicKeys:{architecte:a.publicKey,eclaireur:b.publicKey}});
 const e={agent:'architecte',tenantId:'t',projectId:'p',anomalyId:'a',expectedVersion:1,operation:'repair',idempotencyKey:JSON.stringify(['t','p','a',1,'repair']),actor:'actor-a',receipt:'proof-1',outcome:'success',at:'2026-12-31T10:00:00Z'};
 const signed={...e,signature:sign(e)};assert.equal(verify(signed),true);
 for(const [k,v] of Object.entries({agent:'eclaireur',tenantId:'other',projectId:'other',anomalyId:'other',expectedVersion:2,operation:'diagnose',actor:'other',receipt:'other',outcome:'failure',at:'2026-12-31T11:00:00Z',signature:'invalid'}))assert.equal(verify({...signed,[k]:v}),false,k);
 assert.equal(verify({...signed,signature:undefined}),false);
 assert.equal(createEvidenceVerifier({publicKeys:{architecte:b.publicKey}})(signed),false);
 assert.throws(()=>createEvidenceVerifier({publicKeys:{architecte:a.publicKey,eclaireur:a.publicKey}}),/SHARED_AGENT_KEY/);
 assert.throws(()=>sign({...e,agent:'eclaireur'}),/INVALID_AGENT/);
 assert.throws(()=>sign({...e,idempotencyKey:'forged'}),/INVALID_EVIDENCE/);
});
