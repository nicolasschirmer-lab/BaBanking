// Local cross-check with the real BA lifecycle code, using only synthetic data.
// node scripts/anomaly-integration.mjs /path/to/BA/checkout
import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';import assert from 'node:assert/strict';
import {createAnomalyOverviewApi} from '../src/core/maestro-anomalies.js';
const base=process.argv[2];if(!base)throw Error('BA checkout requis.');
const load=file=>import(pathToFileURL(resolve(base,'src/core',file)).href);
const {makeProject,addItem,updateItem,normalizeWorkspace}=await load('pilotage.js');
const {assignAnomaly}=await load('quality-records.js');
const now=Date.parse('2026-12-31T12:00:00Z'),meta={at:'2026-12-29T12:00:00.000Z',actor:'recette'};
const db={projects:[makeProject('BA','ba'),makeProject('Regula','regula')],active:'ba'};
for(const project of db.projects){
 addItem(db,project.id,{ref:'R-1',title:'Exigence',criteria:'Critère',priority:'P1',dependsOn:[]});
 updateItem(db,project.id,'R-1','En cours','Échec','Détail privé non transmis',meta);
}
assignAnomaly(db.projects[0],'AUTO-R-1','architecte',meta);
const restored=normalizeWorkspace(JSON.parse(JSON.stringify(db)));
const api=createAnomalyOverviewApi({clock:()=>now,resolveGrant:s=>({...s,level:'observer',actions:['read'],revoked:false,expiresAt:now+1000,remainingBudgetCents:0}),loadProject:s=>({...s,project:restored.projects.find(p=>p.id===s.projectId)})});
const r=await api.handle({version:1,method:'GET',path:'/v1/anomalies/overview',principal:{tenantId:'demo',subjectId:'user'},projectIds:['ba','regula']});
assert.equal(r.status,200);assert.equal(r.body.data.counts.total,2);assert.equal(r.body.data.counts.unassignedOpen,1);assert.ok(!JSON.stringify(r).includes('Détail privé non transmis'));
console.log(JSON.stringify(r.body.data,null,2));
