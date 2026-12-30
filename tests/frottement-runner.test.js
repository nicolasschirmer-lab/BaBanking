import test from 'node:test';
import assert from 'node:assert/strict';
import {runFrottementCampaign} from '../src/core/frottement-runner.js';
test('Campaign reports all twenty IDs, expected simulation results',async()=>{const r=await runFrottementCampaign();assert.equal(r.cases.length,20);assert.equal(new Set(r.cases.map(c=>c.id)).size,20);assert.equal(r.passed,20);assert.equal(r.failed,0);assert.equal(r.blocked,0);assert.equal(r.qualified,true);});
