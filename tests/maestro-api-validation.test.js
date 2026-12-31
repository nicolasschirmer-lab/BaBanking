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
