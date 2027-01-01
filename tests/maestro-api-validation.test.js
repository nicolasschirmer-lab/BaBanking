import test from 'node:test';
import assert from 'node:assert/strict';
import {isLoginResponse,isLogoutResponse} from '../src/contracts/maestro-api-validation.js';
const valid={token:'a'.repeat(64),expiresAt:1900000000000};
test('login accepts the documented response',()=>assert.equal(isLoginResponse(valid),true));
test('login rejects malformed responses without throwing',()=>{
 for(const value of [null,undefined,[],{}, {...valid,token:'secret'}, {...valid,token:'A'.repeat(64)}, {...valid,expiresAt:0}, {...valid,expiresAt:NaN}, {...valid,expiresAt:1.5}, {...valid,expiresAt:'1900000000000'}, {...valid,extra:true}, Object.create(valid)]) assert.equal(isLoginResponse(value),false);
});
test('logout accepts only the documented acknowledgement',()=>{
 assert.equal(isLogoutResponse({ok:true}),true);
 for(const value of [null,undefined,[],{}, {ok:false},{ok:1},{ok:'true'},{ok:true,token:'synthetic-secret'},Object.create({ok:true})]) assert.equal(isLogoutResponse(value),false);
});

import {isDashboardResponse} from '../src/contracts/maestro-api-validation.js';
test('dashboard validates scope, counts and proof shape',()=>{
 const scope={tenantId:'tenant-a',projectId:'project-a'};
 const task={runId:'r',key:'k',agent:'sentinelle',state:'completed',quality:'GO',expectedCommit:'a'.repeat(40),receipt:'proof'};
 const dto={...scope,totalTasks:1,counts:{GO:1,NO_GO:0,UNDETERMINED:0},tasks:[task]};
 assert.equal(isDashboardResponse(dto,scope),true);
 for(const invalid of [{...dto,tenantId:'tenant-b'},{...dto,projectId:'project-b'},{...dto,totalTasks:2},{...dto,counts:{...dto.counts,GO:0}},{...dto,tasks:[{...task,receipt:null}]},{...dto,tasks:[{...task,state:'running'}]},{...dto,tasks:[{...task,expectedCommit:'invalid'}]},{...dto,totalTasks:2,tasks:[task,task],counts:{...dto.counts,GO:2}}]) assert.equal(isDashboardResponse(invalid,scope),false);
});

import {isAnomaliesResponse} from '../src/contracts/maestro-api-validation.js';
test('anomaly validator rejects inconsistent lifecycle and foreign scope',()=>{
 const scope={tenantId:'a',projectId:'p'},at='2026-12-31T12:00:00Z';
 const entry={...scope,id:'id',agent:'maestro',code:'ERROR',category:'technical',status:'open',assignee:'architecte',version:0,occurrences:1,firstSeen:at,lastSeen:at,history:[{runId:'r',key:'k',at}]};
 const dto={...scope,entries:[entry]};
 assert.equal(isAnomaliesResponse(dto,scope),true);
 const transition={from:'open',to:'diagnosing',actor:'a1',role:'architecte',action:'diagnose',at,evidence:'proof'};
 const diagnosed={...entry,status:'diagnosing',version:1,lifecycle:[transition]};
 assert.equal(isAnomaliesResponse({...scope,entries:[diagnosed]},scope),true);
 for(const invalid of [{...entry,tenantId:'b'},{...entry,assignee:'sentinelle'},{...entry,occurrences:2},{...entry,version:-1},{...entry,status:'closed',assignee:null},{...diagnosed,lifecycle:[{...transition,role:'sentinelle'}]},{...diagnosed,lifecycle:[{...transition,evidence:null}]}])assert.equal(isAnomaliesResponse({...scope,entries:[invalid]},scope),false);
 assert.equal(isAnomaliesResponse({...scope,entries:[entry,entry]},scope),false);
});

import {isSupervisionResponse,isSupervisionControlResponse} from '../src/contracts/maestro-api-validation.js';
test('supervision and control reject malformed or foreign responses',()=>{
 const scope={tenantId:'a',projectId:'p'},status={active:true,inFlight:false,journalHealthy:true,telemetryHealthy:false,closed:false,intervalMs:60000};
 const telemetry=['architecte','eclaireur','sentinelle','maestro'].map(agent=>({agent,communications:0,errors:0,communicationSuccessRate:null,meanResponseMs:null,lastCommunicationAt:null}));
 const dto={...scope,status,history:[],telemetry};
 assert.equal(isSupervisionResponse(dto,scope),true);
 for(const invalid of [{...dto,tenantId:'b'},{...dto,status:{...status,active:'true'}},{...dto,status:{...status,intervalMs:0}},{...dto,history:[{state:'failed',reason:'secret',at:'2026-12-31T12:00:00Z'}]},{...dto,telemetry:telemetry.slice(1)},{...dto,telemetry:[{...telemetry[0],errors:1},...telemetry.slice(1)]}])assert.equal(isSupervisionResponse(invalid,scope),false);
 assert.equal(isSupervisionControlResponse({...scope,status,changed:true},scope),true);
 assert.equal(isSupervisionControlResponse({...scope,status,changed:'true'},scope),false);
 assert.equal(isSupervisionControlResponse({...scope,projectId:'other',status,changed:true},scope),false);
});
