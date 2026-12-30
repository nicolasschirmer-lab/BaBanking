import test from 'node:test';
import assert from 'node:assert/strict';
import {diagnoseAnomaly as d,diagnoseReport} from '../src/core/campaign-diagnostic.js';
test('orphan triaged as data hypothesis',()=>assert.equal(d({code:'ORPHAN_RESULT'}).diagnosis.category,'data'));
test('failed business assertion does not establish cause',()=>{const x=d({code:'TEST_FAILED'}).diagnosis;assert.equal(x.category,'undetermined');assert.equal(x.rootCause,null);assert.equal(x.confirmed,false)});
test('unknown code safely triaged',()=>assert.equal(d({code:'toString'}).diagnosis.category,'undetermined'));
test('no speculative automatic fix',()=>assert.equal(d({code:'INVALID_STATUS'}).diagnosis.automaticFixAllowed,false));
test('report preserved without mutation',()=>{const a={code:'MISSING_RESULT'};const r={qualified:false,anomalies:[a]};assert.equal(diagnoseReport(r).qualified,false);assert.equal(a.diagnosis,undefined)});
