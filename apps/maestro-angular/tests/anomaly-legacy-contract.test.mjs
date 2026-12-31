import {test} from 'node:test';
import assert from 'node:assert/strict';
import {isAnomaliesResponse as validate} from '../../../src/contracts/maestro-api-validation.js';
const scope={tenantId:'tenant',projectId:'project'};
const at='2026-12-31T12:00:00Z';
const entry={...scope,id:'a1',agent:'architecte',code:'ERROR',category:'technical',status:'open',assignee:'architecte',version:0,occurrences:1,firstSeen:at,lastSeen:at,history:[{runId:'r1',key:'k1',at}]};
const payload=(entries)=>({...scope,entries});
const transition={from:'open',to:'diagnosing',action:'diagnose',actor:'architecte',role:'architecte',at,evidence:'proof'};
const cases=[
 ['valid open',payload([entry]),true],
 ['empty registry',payload([]),true],
 ['cross tenant',payload([{...entry,tenantId:'other'}]),false],
 ['cross project',payload([{...entry,projectId:'other'}]),false],
 ['duplicate',payload([entry,entry]),false],
 ['wrong owner',payload([{...entry,assignee:'sentinelle'}]),false],
 ['invalid history count',payload([{...entry,occurrences:2}]),false],
 ['valid diagnosis',payload([{...entry,status:'diagnosing',lifecycle:[transition]}]),true],
 ['invalid transition role',payload([{...entry,status:'diagnosing',lifecycle:[{...transition,role:'sentinelle'}]}]),false],
 ['missing evidence',payload([{...entry,status:'diagnosing',lifecycle:[{...transition,evidence:null}]}]),false],
 ['premature closure',payload([{...entry,status:'closed',assignee:null}]),false]
];
for(const [name,value,expected] of cases)test('shared anomaly contract: '+name,()=>assert.equal(validate(value,scope),expected));
