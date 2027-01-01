import test from 'node:test';
import assert from 'node:assert/strict';
import {createAtlasApi} from '../src/core/maestro-atlas.js';
import {defaultRegistry} from '../src/core/maestro-registry.js';
import {buildDashboard} from '../src/core/maestro-dashboard.js';
import {createTelemetry} from '../src/core/maestro-telemetry.js';
import {createBudget} from '../src/core/maestro-budget.js';
import {createLicenseLedger} from '../src/core/maestro-license.js';
test('consolidation from actual local MAE-001, 007, 009, 017 and 018 module outputs',async()=>{
 const tenantId='tenant-a',projectId='project-a',scope={tenantId,projectId},productId='regula',clock=()=>1000;
 const registry=defaultRegistry(),agents=registry.list();
 const t=createTelemetry({...scope,componentIds:agents.map(a=>a.id),clock});
 t.heartbeat({...scope,componentId:'eclaireur',sequence:1,health:'healthy'});
 t.heartbeat({...scope,componentId:'sentinelle',sequence:1,health:'degraded'});
 t.recordRun({...scope,componentId:'sentinelle',sequence:2,outcome:'blocked',durationMs:120});
 const budget=createBudget({tenantId,periodId:'p1',limitCents:1000});
 budget.reserve({tenantId,periodId:'p1',id:'r1',estimateCents:250});
 budget.settle({tenantId,periodId:'p1',id:'r1',actualCents:200});
 const ledger=createLicenseLedger({tenantId,clock});
 ledger.install({tenantId,productId,licenseId:'lic1',planId:'demo',revision:1,status:'active',validFrom:100,validUntil:2000,period:{periodId:'p1',start:100,end:2000},features:[{featureId:'consult',projectIds:[projectId],actions:['read'],quotaUnits:0}]});
 const subjectId='admin',baseGrant={subjectId,tenantId,expiresAt:2000,revoked:false};
 const api=createAtlasApi({clock,loadGrants:async()=>[{...baseGrant,projectId,permission:'atlas:technical'},{...baseGrant,projectId:null,permission:'atlas:costs'},{...baseGrant,projectId:null,permission:'atlas:licenses'}],
  loadTechnical:async(s)=>({...s,collectedAt:clock(),dashboard:buildDashboard({...s,agents:registry.list(),runs:[{...s,runId:'r1',state:'blocked'}]}),telemetry:t.snapshot(s)}),
  loadBudget:async({tenantId})=>({tenantId,collectedAt:clock(),budget:budget.snapshot()}),
  loadLicenses:async({tenantId})=>({tenantId,collectedAt:clock(),licenses:[ledger.snapshot({tenantId,productId})]})});
 const r=await api.handle({version:1,method:'GET',path:'/v1/atlas/overview',principal:{subjectId,central:true,mfaVerified:true}});
 assert.equal(r.status,200);const v=r.body.data,p=v.projects[0],client=v.tenants[0];
 assert.equal(p.runs.counts.blocked,1);assert.equal(p.telemetry.states.degraded,1);assert.equal(p.telemetry.states.unknown,2);assert.equal(p.telemetry.alerts.BLOCKED_RUNS,1);assert.equal(p.attention,true);
 assert.equal(p.agents.find(a=>a.agentId==='eclaireur').declaredAvailable,false);
 assert.equal(p.agents.find(a=>a.agentId==='eclaireur').observedState,'healthy');
 assert.equal(client.budget.spentCents,200);assert.equal(client.budget.remainingCents,800);assert.equal(client.licenses.products[0].exhaustedFeatures,1);
 assert.equal(v.summary.attentionProjects,1);
});
