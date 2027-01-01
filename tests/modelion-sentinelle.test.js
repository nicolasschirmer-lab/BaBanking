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
 const anomalies=source.items.filter(x=>x.ref.startsWith('MOD-ANO-'));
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
