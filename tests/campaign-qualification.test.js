import test from 'node:test';
import assert from 'node:assert/strict';
import {qualifyCampaign as q} from '../src/core/campaign-qualification.js';
const pass=id=>({id,status:'passed',expected:1,actual:1,matches:true});
test('complete campaign qualifies',()=>assert.equal(q(['a'],[pass('a')]).qualified,true));
test('empty or malformed campaign rejected',()=>{for(const s of [[],null,{}])assert.equal(q(s,[]).qualified,false)});
test('missing result rejected',()=>assert.equal(q(['a','b'],[pass('a')]).qualified,false));
test('duplicate scope and result rejected',()=>{assert.equal(q(['a','a'],[pass('a')]).qualified,false);assert.equal(q(['a'],[pass('a'),pass('a')]).qualified,false)});
test('orphan result rejected',()=>assert.equal(q(['a'],[pass('a'),pass('b')]).qualified,false));
test('unsupported pass rejected',()=>{assert.equal(q(['a'],[{id:'a',status:'passed'}]).qualified,false);assert.equal(q(['a'],[{...pass('a'),matches:false}]).qualified,false)});
test('qualification recalculated after change',()=>{const r=pass('a');assert.equal(q(['a'],[r]).qualified,true);r.status='failed';assert.equal(q(['a'],[r]).qualified,false)});
test('invalid status and blocked result rejected',()=>{for(const status of ['unknown','blocked','pending'])assert.equal(q(['a'],[{...pass('a'),status}]).qualified,false)});

test('false success rejected despite matches flag',()=>assert.equal(q(['a'],[{...pass('a'),actual:2}]).qualified,false));
test('JSON object key order is irrelevant',()=>assert.equal(q(['a'],[{...pass('a'),expected:{a:1,b:[2]},actual:{b:[2],a:1}}]).qualified,true));
test('nonfinite and cyclic evidence rejected',()=>{const c={};c.self=c;for(const v of [NaN,Infinity,c,new Date()])assert.equal(q(['a'],[{...pass('a'),expected:v,actual:v}]).qualified,false)});
