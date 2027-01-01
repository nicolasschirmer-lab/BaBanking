import {test} from 'node:test';
import assert from 'node:assert/strict';
import {selectPortfolioWork} from '../src/core/maestro-blocker-policy.js';
const item={id:'a',projectId:'mercure',priority:1,authorized:true,ready:true,dependencies:[],agentId:'agent',environmentId:'dev',financialCommitment:false};
const base={items:[item],blockers:[],completed:[],agents:[{id:'agent',available:true}],environments:[{id:'dev',available:true}],now:100};
const select=(patch={})=>selectPortfolioWork({...base,...patch});
test('selects by priority then identifier',()=>assert.deepEqual(select({items:[{...item,id:'b'},{...item,id:'c',priority:2},item]}),{status:'selected',id:'a'}));
test('requires completed dependencies and no active blockers',()=>{const items=[{...item,dependencies:['d']}];assert.equal(select({items}).status,'no-accessible-work');assert.equal(select({items,completed:['d']}).status,'selected');assert.equal(select({items,completed:['d'],blockers:[{id:'d'}]}).status,'no-accessible-work');});
test('rejects missing unavailable or ambiguous resources',()=>{for(const key of ['agents','environments']){const id=base[key][0].id;for(const value of [[],[{id,available:false}],[{id,available:true},{id,available:true}]])assert.equal(select({[key]:value}).status,'no-accessible-work');}});
test('rejects paid or unknown cost and unauthorized work',()=>{for(const patch of [{financialCommitment:true},{financialCommitment:undefined},{authorized:false},{ready:false},{projectId:''},{priority:NaN}])assert.equal(select({items:[{...item,...patch}]}).status,'no-accessible-work');});
test('excludes completed and attempted work',()=>{assert.equal(select({completed:['a']}).status,'no-accessible-work');assert.equal(select({attempted:['a']}).status,'no-accessible-work');assert.equal(select({attempted:['a'],maxAttempts:1}).status,'budget-exhausted');});
test('rejects duplicate IDs and malformed snapshot',()=>{assert.throws(()=>select({items:[item,item]}),TypeError);assert.throws(()=>select({agents:null}),TypeError);});
test('does not mutate input',()=>{const snapshot=structuredClone(base);selectPortfolioWork(snapshot);assert.deepEqual(snapshot,base);});

import {selectCompatiblePortfolioWork} from '../src/core/maestro-blocker-policy.js';
const compatible={...base,items:[{...item,requiredSkills:['sql']}],agents:[{id:'agent',available:true,projectIds:['mercure'],skills:['sql']}],environments:[{id:'dev',available:true,projectIds:['mercure']}]};
test('compatible resources permit selection',()=>assert.equal(selectCompatiblePortfolioWork(compatible).status,'selected'));
test('missing skill or project grant denies selection',()=>{for(const patch of [{agents:[{...compatible.agents[0],skills:[]}]},{agents:[{...compatible.agents[0],projectIds:[]}]},{environments:[{...compatible.environments[0],projectIds:['other']}]},{items:[item]}])assert.equal(selectCompatiblePortfolioWork({...compatible,...patch}).status,'no-accessible-work');});
