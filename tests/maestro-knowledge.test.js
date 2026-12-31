import test from 'node:test';
import assert from 'node:assert/strict';
import {createKnowledgeBase} from '../src/core/maestro-knowledge.js';
const entry={tenantId:'t',id:'k1',signature:'E01',component:'editor',version:'1',solutionRef:'fix-1',evidenceRef:'report-1',authorId:'a',qualifierId:'q',qualified:true};
const query={tenantId:'t',signature:'E01',component:'editor',version:'1'};
test('exact qualified candidate still requires requalification',()=>{const k=createKnowledgeBase({tenantId:'t'});k.add(entry);const r=k.find(query);assert.equal(r.status,'candidate');assert.equal(r.requiresRequalification,true);assert.equal(k.find({...query,version:'2'}).status,'miss');});
test('reject cross tenant and unqualified or self-qualified entries',()=>{const k=createKnowledgeBase({tenantId:'t'});for(const patch of [{tenantId:'other'},{qualified:false},{qualifierId:'a'}])assert.throws(()=>k.add({...entry,...patch}));assert.throws(()=>k.find({...query,tenantId:'other'}));});
test('ambiguity and withdrawal',()=>{const k=createKnowledgeBase({tenantId:'t'});k.add(entry);k.add({...entry,id:'k2'});assert.equal(k.find(query).status,'ambiguous');k.withdraw({tenantId:'t',id:'k2'});assert.equal(k.find(query).status,'candidate');k.withdraw({tenantId:'t',id:'k1'});assert.equal(k.find(query).status,'miss');});
test('returned records isolated and duplicates denied',()=>{const k=createKnowledgeBase({tenantId:'t'});k.add(entry);k.find(query).matches[0].solutionRef='bad';assert.equal(k.find(query).matches[0].solutionRef,'fix-1');assert.throws(()=>k.add(entry));});
