import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createOidcAdapter} from '../src/core/maestro-oidc-adapter.js';
import {createOidcFlowRegistry} from '../src/core/maestro-oidc-flow.js';
import {createOidcClaimsPolicy} from '../src/core/maestro-oidc-policy.js';
const issuer='https://id.example',browserBinding='a'.repeat(43);
function fixture({patch={},userPatch={},exchangeError=false}={}){
 const calls=[];
 const adapter=createOidcAdapter({flows:createOidcFlowRegistry(),validateVerifiedClaims:createOidcClaimsPolicy({issuer,audience:'maestro',allowedAcr:['mfa'],now:()=>1000000}),exchangeVerifiedCode:async({nonce,verifier})=>{calls.push('exchange');assert.equal(verifier.length,43);if(exchangeError)throw Error('exchange failed');return {iss:issuer,sub:'alice',aud:'maestro',iat:990,exp:1100,nonce,acr:'mfa',...patch};},findUser:async()=>({issuer,subject:'alice',id:'u1',tenantId:'tenant-a',active:true,...userPatch}),sessions:{issue:p=>{calls.push('issue');return p;}}});
 const {state}=adapter.begin(browserBinding);return {adapter,calls,input:{state,browserBinding,code:'test-code'}};
}
test('verified identity maps to internal tenant',async()=>{const {adapter,input,calls}=fixture();assert.deepEqual(await adapter.complete(input),{id:'u1',tenantId:'tenant-a'});assert.deepEqual(calls,['exchange','issue']);});
for(const [name,options] of Object.entries({'missing MFA':{patch:{acr:undefined}},'foreign issuer':{patch:{iss:'https://evil.example'}},'disabled user':{userPatch:{active:false}},'wrong subject':{userPatch:{subject:'bob'}},'missing tenant':{userPatch:{tenantId:''}},'exchange failure':{exchangeError:true}}))test('deny '+name,async()=>{const {adapter,input,calls}=fixture(options);await assert.rejects(adapter.complete(input));assert.deepEqual(calls,['exchange']);});
test('replay cannot exchange code again',async()=>{const {adapter,input,calls}=fixture();await adapter.complete(input);await assert.rejects(adapter.complete(input));assert.deepEqual(calls,['exchange','issue']);});
test('wrong browser cannot exchange code',async()=>{const {adapter,input,calls}=fixture();await assert.rejects(adapter.complete({...input,browserBinding:'b'.repeat(43)}));assert.deepEqual(calls,[]);});
test('invalid code rejected before exchange',async()=>{const {adapter,input,calls}=fixture();await assert.rejects(adapter.complete({...input,code:''}));assert.deepEqual(calls,[]);});
