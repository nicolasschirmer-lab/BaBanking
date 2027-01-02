import test from 'node:test';
import assert from 'node:assert/strict';
import {portfolioRegistry} from '../data/portfolio-registry.js';
import {makeProject,addItem,updateItem} from '../src/core/pilotage.js';
import {reportAnomaly,markFixed} from '../src/core/quality-records.js';
import {runDocumentaryCampaign,campaignResult,projectDecision} from '../src/core/sentinelle.js';

// A temporary projection of S0 only. No local workspace or central status is changed.
// P0 is mapped to P1 solely because the legacy local quality API accepts P1–P3.
test('actual MODELION S0 backlog remains NO-GO while independent verification is absent',()=>{
 const source=portfolioRegistry.projects.find(p=>p.id==='modelion');
 const project=makeProject('MODELION S0 - gate documentaire','modelion-s0-gate');
 const db={projects:[project]};
 const pbis=source.items.filter(x=>/^MOD-00[1-8]$/.test(x.ref));
 assert.equal(pbis.length,8);
 for(const p of pbis){
  addItem(db,project.id,{ref:p.ref,title:p.title,criteria:p.criteria,priority:p.priority==='P0'?'P1':p.priority,dependsOn:[]});
  updateItem(db,project.id,p.ref,'En cours','À exécuter','');
 }
 const anomalies=source.items.filter(x=>x.ref.startsWith('MOD-ANO-')&&x.roadmapSprint===0);
 assert.equal(anomalies.length,4);
 for(const a of anomalies){
  reportAnomaly(project,{id:a.ref,ref:a.parent,title:a.title,priority:a.priority});
  markFixed(project,a.ref,a.source);
 }
 assert.ok(project.anomalies.every(a=>a.status==='À rejouer'));
 const campaign=runDocumentaryCampaign(project,'modelion-s0-doc-gate');
 const decision=projectDecision(project);
 assert.equal(decision.qualified,false);assert.equal(decision.openAnomalies,4);
 assert.equal(campaignResult(campaign).qualified,false);
 assert.equal(campaign.cases.length,19);
 console.log('MODELION — gate documentaire local : NO-GO, 8 PBI sans verdict indépendant, 4 anomalies à rejouer.');
});

// Positive projection only from the actual archived independent decision, not a generic green CI.
test('Sentinelle observed scoped verdict supports documentary replay and four technical closures',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {closeAfterReplay}=await import('../src/core/quality-records.js');
 const verdict=JSON.parse(await readFile(new URL('../docs/qa/modelion-s0-verdict-observed.json',import.meta.url),'utf8'));
 assert.equal(verdict.qualification,'PASS_TECHNIQUE_S0');
 assert.equal(verdict.head,'8477fd29b5befb71570ec8be00a70b65af1a64ee');
 assert.equal(verdict.artifactId,18375609133);
 assert.equal(verdict.mergeAuthorization,'NOT_GRANTED');assert.equal(verdict.deploymentAuthorization,'NOT_GRANTED');
 assert.equal(new Set(verdict.cases).size,8);
 const source=portfolioRegistry.projects.find(p=>p.id==='modelion');
 const project=makeProject('MODELION S0 - actual documentary projection','modelion-s0-observed');
 const db={projects:[project]},pbis=source.items.filter(x=>/^MOD-00[1-8]$/.test(x.ref)),anomalies=source.items.filter(x=>x.ref.startsWith('MOD-ANO-')&&x.roadmapSprint===0);
 assert.equal(pbis.length,8);assert.equal(anomalies.length,4);
 for(const p of pbis){
  assert.equal(p.status,'Qualifié techniquement S0 — non fusionné');
  assert.match(p.evidence,/sentinelle\/actions\/runs\/53078856838$/);
  addItem(db,project.id,{ref:p.ref,title:p.title,criteria:p.criteria,priority:p.priority==='P0'?'P1':p.priority,dependsOn:[]});
 }
 for(const a of anomalies){
  assert.equal(verdict.anomalyReplay[a.ref].result,'PASS');
  assert.ok(verdict.anomalyReplay[a.ref].cases.length>0&&verdict.anomalyReplay[a.ref].cases.every(x=>verdict.cases.includes(x)));
  assert.match(a.status,/^Clôturée techniquement/);
  reportAnomaly(project,{id:a.ref,ref:a.parent,title:a.title,priority:a.priority});markFixed(project,a.ref,a.source);
  assert.throws(()=>closeAfterReplay(project,a.ref));
 }
 for(const p of pbis)updateItem(db,project.id,p.ref,'Terminé','Réussi',p.evidence);
 for(const a of anomalies)closeAfterReplay(project,a.ref);
 const q=projectDecision(project),c=runDocumentaryCampaign(project,'modelion-s0-observed-gate');
 assert.equal(q.qualified,true);assert.equal(q.openAnomalies,0);assert.equal(q.passed,8);
 assert.equal(c.cases.length,19);assert.equal(campaignResult(c).qualified,true);
 console.log('MODELION — projection documentaire du verdict observé : 8/8 PBI, 4/4 anomalies clôturées, aucune autorisation de fusion.');
});
