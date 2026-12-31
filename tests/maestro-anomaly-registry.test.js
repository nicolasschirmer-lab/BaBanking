import {test} from 'node:test';
import assert from 'node:assert/strict';
import {recordAnomaly} from '../src/core/maestro-anomaly-registry.js';
const d={tenantId:'t',projectId:'p',runId:'r',key:'k',agent:'architecte',code:'GITHUB_READ_FAILED'};
const at='2026-12-31T10:00:00Z';
test('deduplicates within project and preserves original history',()=>{
 const first=recordAnomaly([],d,at);
 const next=recordAnomaly(first,{...d,runId:'r2'},'2026-12-31T10:01:00Z');
 assert.equal(next.length,1);assert.equal(next[0].occurrences,2);assert.equal(next[0].history.length,2);assert.equal(first[0].occurrences,1);
});
test('isolates tenants and projects and sanitizes unknown codes',()=>{
 let entries=recordAnomaly([],d,at);
 entries=recordAnomaly(entries,{...d,tenantId:'other'},at);
 entries=recordAnomaly(entries,{...d,projectId:'other'},at);
 entries=recordAnomaly(entries,{...d,code:'secret fixture'},at);
 assert.equal(entries.length,4);assert.equal(entries[3].code,'UNCLASSIFIED_ERROR');assert.equal(JSON.stringify(entries).includes('secret fixture'),false);
 assert.throws(()=>recordAnomaly(entries,{...d,key:''},at),/INVALID_DIAGNOSTIC/);
});
