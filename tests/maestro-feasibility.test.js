import test from 'node:test';
import assert from 'node:assert/strict';
import {assessFeasibility,weights} from '../src/core/maestro-feasibility.js';
const criteria=Object.fromEntries(Object.keys(weights).map(k=>[k,{score:80,evidenceRef:'report-'+k}]));
const base={projectId:'p',criteria,blockers:[],assessedAt:'2026-12-31T00:00:00Z'};
test('weighted score and complete evidence',()=>{const r=assessFeasibility(base);assert.equal(r.score,80);assert.equal(r.evidenceCoverage,100);assert.equal(r.status,'favorable');});
test('missing evidence does not inflate score',()=>{const r=assessFeasibility({...base,criteria:{architecture:criteria.architecture}});assert.equal(r.score,null);assert.equal(r.evidenceCoverage,20);assert.equal(r.status,'insufficient_evidence');});
test('critical blocker overrides favorable score',()=>{assert.equal(assessFeasibility({...base,blockers:[{id:'b',severity:'critical',evidenceRef:'report'}]}).status,'blocked');});
test('reject invalid scores and absent proof',()=>{for(const c of [{score:101,evidenceRef:'r'},{score:80,evidenceRef:''}])assert.throws(()=>assessFeasibility({...base,criteria:{...criteria,architecture:c}}));});
