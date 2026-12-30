import test from 'node:test';
import assert from 'node:assert/strict';
import {campaignReport as report} from '../src/core/campaign-report.js';
const base={campaignId:'C1',version:'v2',scope:['A']};
test('failed case produces traceable anomaly',()=>{const r=report({...base,results:[{id:'A',status:'failed',expected:1,actual:2,evidenceRefs:['trace.zip']}]});assert.equal(r.qualified,false);assert.deepEqual(r.anomalies[0],{id:'C1-ANO-001',campaignId:'C1',version:'v2',scenarioId:'A',code:'TEST_FAILED',severity:'blocking',expected:1,actual:2,evidenceRefs:['trace.zip'],status:'open',cause:null})});
test('missing case does not invent evidence',()=>{const a=report({...base,results:[]}).anomalies[0];assert.equal(a.code,'MISSING_RESULT');assert.deepEqual(a.evidenceRefs,[]);assert.equal(a.actual,null)});
test('qualified report has no anomalies',()=>assert.deepEqual(report({...base,results:[{id:'A',status:'passed',expected:1,actual:1,matches:true}]}).anomalies,[]));
test('campaign identity required',()=>assert.throws(()=>report({...base,version:''})));
