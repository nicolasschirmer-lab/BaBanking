import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createOidcProvider} from '../src/core/maestro-oidc-provider.js';
const issuer='https://identity.example',redirectUri='https://maestro.example/callback',state='s'.repeat(43),nonce='n'.repeat(43),challenge='c'.repeat(43),verifier='v'.repeat(43);
function fixture({claims={sub:'alice'},failure=false}={}){
 const calls=[],config={};
 const oidc={discovery:async(...args)=>{calls.push(['discovery',...args]);return config;},buildAuthorizationUrl:(...args)=>{calls.push(['authorize',...args]);return new URL(issuer+'/authorize');},authorizationCodeGrant:async(...args)=>{calls.push(['grant',...args]);if(failure)throw Error('exchange failed');return {claims:()=>claims};}};
 return {calls,config,options:{oidc,issuer,redirectUri,clientId:'maestro',clientSecret:'test-only'}};
}
test('discovery and authorization forward PKCE state and nonce',async()=>{const {options,calls,config}=fixture();const p=await createOidcProvider(options);assert.equal(calls[0][1].origin,issuer);assert.equal(p.authorizationUrl({state,nonce,challenge}),issuer+'/authorize');assert.deepEqual(calls[1],['authorize',config,{redirect_uri:redirectUri,scope:'openid',response_type:'code',state,nonce,code_challenge:challenge,code_challenge_method:'S256'}]);});
test('grant forwards verifier and nonce and requires ID token',async()=>{const {options,calls,config}=fixture();const p=await createOidcProvider(options);assert.deepEqual(await p.exchangeVerifiedCode({code:'abc',verifier,nonce}),{sub:'alice'});assert.equal(calls[1][1],config);assert.equal(calls[1][2].searchParams.get('code'),'abc');assert.deepEqual(calls[1][3],{pkceCodeVerifier:verifier,expectedNonce:nonce,idTokenExpected:true});});
test('reject insecure endpoints before discovery',async()=>{const {options,calls}=fixture();for(const patch of [{issuer:'http://identity.example'},{redirectUri:'http://maestro.example/callback'},{redirectUri:redirectUri+'?x=1'},{clientSecret:''}])await assert.rejects(createOidcProvider({...options,...patch}));assert.equal(calls.length,0);});
test('reject malformed flow before authorization or grant',async()=>{const {options,calls}=fixture();const p=await createOidcProvider(options);assert.throws(()=>p.authorizationUrl({state:'bad',nonce,challenge}));await assert.rejects(p.exchangeVerifiedCode({code:'abc',verifier:'bad',nonce}));assert.equal(calls.length,1);});
test('reject missing claims',async()=>{const {options}=fixture({claims:undefined});const p=await createOidcProvider({...options,oidc:{...options.oidc,authorizationCodeGrant:async()=>({claims:()=>undefined})}});await assert.rejects(p.exchangeVerifiedCode({code:'abc',verifier,nonce}),/UNAUTHENTICATED/);});
test('propagate failed exchange without returning identity',async()=>{const {options}=fixture({failure:true});const p=await createOidcProvider(options);await assert.rejects(p.exchangeVerifiedCode({code:'abc',verifier,nonce}),/exchange failed/);});
