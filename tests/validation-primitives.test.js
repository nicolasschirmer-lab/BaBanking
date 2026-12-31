import test from 'node:test';
import assert from 'node:assert/strict';
import {isNonEmptyString,isNonNegativeSafeInteger} from '../src/core/validation-primitives.js';
test('shared text predicate preserves strict string and trim semantics',()=>{
 for(const v of ['a',' é ','0'])assert.equal(isNonEmptyString(v),true);
 for(const v of ['', ' \t\n',null,undefined,0,false,new String('a'),{}])assert.equal(isNonEmptyString(v),false);
});
test('shared natural integer predicate preserves safe integer boundaries',()=>{
 for(const v of [0,-0,1,Number.MAX_SAFE_INTEGER])assert.equal(isNonNegativeSafeInteger(v),true);
 for(const v of [-1,0.5,NaN,Infinity,Number.MAX_SAFE_INTEGER+1,'1',null,undefined,1n])assert.equal(isNonNegativeSafeInteger(v),false);
});
