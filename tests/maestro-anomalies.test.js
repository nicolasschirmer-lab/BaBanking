import test from 'node:test';
import assert from 'node:assert/strict';
import {createAnomalyOverviewApi} from '../src/core/maestro-anomalies.js';
import {reportAnomaly,assignAnomaly} from '../src/core/anomaly-registry.js';
const observed=Date.parse('2026-12-31T12:00:00.000Z'),at={at:'2026-12-29T12:00:00.000Z',actor:'testeur'};
const principal={tenantId:'tenant',subjectId:'user'};
const req={version:1,method:'GET',path:'/v1/anomalies/overview',principal,projectIds:['ba','regula']};
const grant=({tenantId,subjectId,projectId})=>({tenantId,subjectId,projectId,revoked:false,expiresAt:observed+1000,level:'observer',actions:['read'],remainingBudgetCents:0});
function source({tenantId,projectId}){
 const project={id:projectId,name:'PRIVATE PROJECT',qualityRevision:1,backlog:[{ref:'R-1',test:{status:'À exécuter',evidence:''}}],anomalies:[]};
 reportAnomaly(project,{id:'m',ref:'R-1',title:'PRIVATE TITLE',priority:'P1'},at);
 if(projectId==='ba')assignAnomaly(project,'m','architecte',at);
 return {tenantId,projectId,project};
}
const create=(o={})=>createAnomalyOverviewApi({loadProject:source,resolveGrant:grant,clock:()=>observed,...o});
test('Maestro reads counts from two real shared-engine projects; no raw private content',async()=>{
 const r=await create().handle(req);assert.equal(r.status,200);const d=r.body.data;
 assert.equal(d.complete,true);assert.equal(d.counts.total,2);assert.equal(d.counts.criticalOpen,2);assert.equal(d.counts.unassignedOpen,1);assert.equal(d.counts.oldestOpenDays,2);
 assert.equal(d.projects.length,2);assert.doesNotMatch(JSON.stringify(r),/PRIVATE|testeur|correction|replayEvidence/);
});
test('unauthorized scope fails before any data access',async()=>{
 let loads=0;const api=create({loadProject:s=>{loads++;return source(s)},resolveGrant:s=>({...grant(s),projectId:s.projectId==='regula'?'other':s.projectId})});
 assert.equal((await api.handle(req)).status,403);assert.equal(loads,0);
});
test('wrong tenant or project, corrupted source and unavailable are never zero-count success',async()=>{
 for(const bad of [{tenantId:'other'},{projectId:'other'},{project:{id:'other'}},{project:{id:'regula',backlog:[],anomalies:[{id:'m'}]}}]){
  const api=create({loadProject:s=>s.projectId==='regula'?{...source(s),...bad}:source(s)});
  const d=(await api.handle(req)).body.data;
  assert.equal(d.complete,false);assert.equal(d.availableProjects,1);assert.equal(d.unavailableProjects,1);assert.equal(d.projects[1].counts,null);assert.equal(d.counts.total,1);
 }
});
test('grant revocation during collection discards all output',async()=>{
 let revoke=false;const api=create({loadProject:s=>{revoke=true;return source(s)},resolveGrant:s=>({...grant(s),revoked:revoke})});
 const r=await api.handle(req);assert.equal(r.status,403);assert.equal(r.body.error,'AUTHORIZATION_CHANGED');assert.equal(r.body.data,undefined);
});
test('all final grants checked at same observation time so early grant expiry is caught',async()=>{
 let now=observed,first=0;
 const api=create({clock:()=>now,resolveGrant:s=>{if(s.projectId==='ba')first++;if(s.projectId==='regula'&&first===3)now=observed+20;return {...grant(s),expiresAt:s.projectId==='ba'?observed+10:observed+1000};}});
 const r=await api.handle(req);assert.equal(r.status,403);assert.equal(r.body.error,'AUTHORIZATION_CHANGED');
});
test('route, auth, method, duplicate projects and clocks fail closed',async()=>{
 const api=create();
 for(const [patch,status] of [[{method:'POST'},405],[{path:'/v1/other'},404],[{principal:null},401],[{version:2},400],[{projectIds:['ba','ba']},400]])assert.equal((await api.handle({...req,...patch})).status,status);
 let now=observed;assert.equal((await create({clock:()=>now--}).handle(req)).status,500);
});
test('all unavailable projects yield unknown totals, not zero anomalies',async()=>{
 const api=create({loadProject:()=>null});const d=(await api.handle(req)).body.data;
 assert.equal(d.complete,false);assert.equal(d.availableProjects,0);assert.equal(d.counts,null);assert.ok(d.projects.every(p=>p.counts===null));
});
