import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createOidcClaimsPolicy} from '../src/core/maestro-oidc-policy.js';
const issuer='https://id.example',audience='maestro',nonce='test-nonce';
const policy=createOidcClaimsPolicy({issuer,audience,allowedAcr:['provider-mfa'],now:()=>1000000});
const claims={iss:issuer,sub:'alice',aud:audience,iat:990,exp:1100,nonce,acr:'provider-mfa'};
test('accept verified claims with configured MFA',()=>assert.deepEqual(policy(claims,nonce),{issuer,subject:'alice'}));
for(const [name,patch] of Object.entries({
 'foreign issuer':{iss:'https://evil.example'},'foreign audience':{aud:'other'},'missing authorized party':{aud:[audience,'other']},'wrong authorized party':{azp:'other'},'expired':{exp:1000},'future issuance':{iat:1001},'future validity':{nbf:1001},'wrong nonce':{nonce:'other'},'missing MFA':{acr:undefined},'unknown MFA':{acr:'password'},'missing subject':{sub:''}
}))test('reject '+name,()=>assert.throws(()=>policy({...claims,...patch},nonce),/UNAUTHENTICATED/));
test('accept multi audience with correct authorized party',()=>assert.equal(policy({...claims,aud:[audience,'other'],azp:audience},nonce).subject,'alice'));
test('reject missing expected nonce',()=>assert.throws(()=>policy(claims,''),/UNAUTHENTICATED/));
test('reject empty MFA allowlist',()=>assert.throws(()=>createOidcClaimsPolicy({issuer,audience,allowedAcr:[]})));
