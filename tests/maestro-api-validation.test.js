import test from 'node:test';
import assert from 'node:assert/strict';
import {isLoginResponse,isLogoutResponse} from '../src/contracts/maestro-api-validation.js';
const valid={token:'a'.repeat(64),expiresAt:1900000000000};
test('login accepts the documented response',()=>assert.equal(isLoginResponse(valid),true));
test('login rejects malformed responses without throwing',()=>{
 for(const value of [null,undefined,[],{}, {...valid,token:'secret'}, {...valid,token:'A'.repeat(64)}, {...valid,expiresAt:0}, {...valid,expiresAt:NaN}, {...valid,expiresAt:1.5}, {...valid,expiresAt:'1900000000000'}, {...valid,extra:true}, Object.create(valid)]) assert.equal(isLoginResponse(value),false);
});
test('logout accepts only the documented acknowledgement',()=>{
 assert.equal(isLogoutResponse({ok:true}),true);
 for(const value of [null,undefined,[],{}, {ok:false},{ok:1},{ok:'true'},{ok:true,token:'synthetic-secret'},Object.create({ok:true})]) assert.equal(isLogoutResponse(value),false);
});
