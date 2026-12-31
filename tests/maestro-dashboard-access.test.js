import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSessionRegistry} from '../src/core/maestro-session.js';
import {createDashboardAccess} from '../src/core/maestro-dashboard-access.js';
const task={tenantId:'t',projectId:'p',runId:'r',key:'k',agent:'sentinelle'};
test('dashboard access requires live session and exact grants',async()=>{
 const sessions=createSessionRegistry(),{token}=sessions.issue({id:'u',tenantId:'t'});
 const project={userId:'u',tenantId:'t',projectId:'p',action:'dashboard:read'};
 const grant={...project,...task,action:'task:read'};
 let grants=[project,grant],reads=0;
 const read=createDashboardAccess({sessions,findGrants:async()=>grants,listTaskScopes:async()=>[task],orchestrator:{status:async s=>{reads++;return {...s,state:'pending',quality:'UNDETERMINED'};}}});
 const args={credential:token,projectId:'p'};
 assert.equal((await read(args)).counts.UNDETERMINED,1);
 for(const patch of [{revoked:true},{userId:'v'},{tenantId:'other'},{projectId:'other'},{runId:'other'},{key:'other'},{agent:'architecte'}]){
 grants=[project,{...grant,...patch}];await assert.rejects(read(args),/FORBIDDEN/);
 }
 grants=[grant];await assert.rejects(read(args),/FORBIDDEN/);
 grants=[project,grant];sessions.revoke(token);await assert.rejects(read(args),/UNAUTHENTICATED/);assert.equal(reads,1);
});
