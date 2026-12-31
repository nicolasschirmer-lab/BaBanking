import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {associateProject,createRegisteredProject} from '../src/core/portfolio-registry.js';
import {normalizeQuality} from '../src/core/quality-records.js';
const src='https://github.com/nicolasschirmer-lab/BaBanking/issues/1';
function fixture(){
 const db={projects:[{id:'local',name:'P1',docs:{x:{y:1}},backlog:[],qualityRevision:0,anomalies:[],campaigns:[]}],active:null};
 const registry={schemaVersion:1,revision:1,observedOn:'2026-12-31',projects:[{id:'p1',name:'P1',source:src,coverage:'documented',items:[{ref:'A',title:'Exigence',priority:'P0',status:'À faire',source:src}]},{id:'p2',name:'P2',source:null,coverage:'to_consolidate',items:[]}]};
 return {db,registry};
}
test('association validates the complete registry without copying it into local project',()=>{
 const {db,registry}=fixture();const x=associateProject(db,registry,'p1','local');
 assert.equal(x.projects[0].registryId,'p1');assert.equal(x.projects[0].backlog.length,0);assert.equal(x.active,'local');
 x.projects[0].docs.x.y=99;assert.equal(db.projects[0].docs.x.y,1);
 assert.equal(db.projects[0].registryId,undefined);
 registry.projects[1].coverage='documented';assert.throws(()=>associateProject(db,registry,'p1','local'),/Projet du registre invalide/);
});
test('creation remains isolated and duplicate linkage fails',()=>{
 const {db,registry}=fixture();const x=createRegisteredProject(db,registry,'p2','new');
 assert.equal(x.projects.length,2);assert.equal(db.projects.length,1);assert.equal(x.active,'new');
 assert.throws(()=>createRegisteredProject(x,registry,'p2','again'),/déjà/);
});
const date='2026-12-31T00:00:00Z',projectId='local',revision=1;
function history(n=3){
 const campaigns=[];
 for(let i=0;i<n;i++){
  const id='doc'+i;
  campaigns.push({id,projectId,kind:'documentaire',revision,date,cases:[{id:'X',status:'passed',expected:true,actual:true}]});
  campaigns.push({id:'orch'+i,projectId,kind:'orchestration',revision,date,cases:[{id:'ETAPE-DOC',status:'passed',expected:true,actual:{campaignId:id,total:1,passed:1,revision}}]});
 }
 return {id:projectId,backlog:[],qualityRevision:revision,anomalies:[],campaigns};
}
test('history index accepts long chronological history unchanged',()=>{const p=history(1000);assert.deepEqual(normalizeQuality(p),p);});
test('history rejects future references, duplicate IDs and false evidence',()=>{
 for(const mutate of [p=>p.campaigns[1].cases[0].actual.campaignId='doc2',p=>p.campaigns[2].id='doc0',p=>p.campaigns[1].cases[0].actual.passed=0,p=>p.campaigns[0].cases[0].status='failed',p=>p.campaigns[1].cases[0].status='failed']){
  const p=history();mutate(p);assert.throws(()=>normalizeQuality(p),/Campagne invalide|Preuve d’orchestration incohérente/);
 }
});
test('service worker precaches shared browser dependency',async()=>{
 let handler;let pending;let assets=[];
 const ctx={self:{addEventListener:(name,fn)=>{if(name==='install')handler=fn;}},caches:{open:async()=>({addAll:async paths=>{assets=paths;}})}};
 runInNewContext(readFileSync(new URL('../service-worker.js',import.meta.url),'utf8'),ctx);
 handler({waitUntil:p=>{pending=p;}});await pending;
 assert.ok(assets.includes('./src/core/validation-primitives.js'));
 assert.ok(assets.every(p=>existsSync(new URL('../'+p,import.meta.url))));
});
