import test from 'node:test';
import assert from 'node:assert/strict';
import {reportAnomaly,assignAnomaly,markFixed,closeAfterReplay,afterResult,validateAnomalies,anomalyDetails,buildAnomalyPortfolio,aggregateAnomalyCounts,touch} from '../src/core/anomaly-registry.js';
const at=day=>({at:`2026-12-${String(day).padStart(2,'0')}T00:00:00.000Z`,actor:'testeur'});
const project=(id='a')=>({id,name:'Projet '+id,qualityRevision:1,backlog:[{ref:'R-1',test:{status:'À exécuter',evidence:''}}],anomalies:[]});
const input={id:'M1',ref:'R-1',title:'Erreur',priority:'P2'};
function result(p,status,day,evidence='PV'){
 touch(p);p.backlog[0].test={status,evidence};p.backlog[0].testRevision=p.qualityRevision;afterResult(p,'R-1',status,at(day));
}
test('automatic failure creates a single historical anomaly; repeated failure is recorded',()=>{
 const p=project();result(p,'Échec',1);result(p,'Bloqué',2);
 assert.equal(p.anomalies.length,1);const a=p.anomalies[0],d=anomalyDetails(a,Date.parse(at(5).at));
 assert.equal(a.id,'AUTO-R-1');assert.equal(d.ageDays,4);assert.deepEqual(d.events.map(e=>e.action),['detected','failure']);assert.equal(d.reopenedObserved,0);
});
test('assignment, correction, new replay, closure and regression preserve evidence',()=>{
 const p=project();reportAnomaly(p,input,at(1));assignAnomaly(p,'M1','architecte',at(2));markFixed(p,'M1','Patch A',at(3));
 assert.throws(()=>closeAfterReplay(p,'M1',at(4)),/Nouveau résultat/);
 result(p,'Réussi',4,'PV frais');closeAfterReplay(p,'M1',at(5));
 assert.equal(p.anomalies[0].status,'Clôturée');assert.throws(()=>assignAnomaly(p,'M1','eclaireur',at(5)));
 result(p,'Échec',6,'KO');
 const a=p.anomalies.find(x=>x.id==='M1'),d=anomalyDetails(a,Date.parse(at(7).at));
 assert.equal(a.status,'Ouverte');assert.equal(a.correction,'');assert.equal(d.assignee,'architecte');assert.equal(d.reopenedObserved,1);
 assert.deepEqual(d.events.map(e=>e.action),['declared','assigned','corrected','closed','reopened']);
 assert.equal(d.events.find(e=>e.action==='closed').state.replayEvidence,'PV frais');
 assert.equal(d.events.find(e=>e.action==='corrected').state.correction,'Patch A');
 const copy=JSON.parse(JSON.stringify(p));assert.deepEqual(validateAnomalies(copy),p.anomalies);
});
test('legacy records have unknown creation date, not fabricated historical age',()=>{
 const p=project();p.anomalies=[{...input,status:'Ouverte',correction:'',fixedAt:null,replayEvidence:''}];
 assert.equal(anomalyDetails(p.anomalies[0],Date.parse(at(9).at)).ageDays,null);
 assignAnomaly(p,'M1','regula',at(8));const d=anomalyDetails(p.anomalies[0],Date.parse(at(9).at));
 assert.equal(d.createdAt,null);assert.equal(d.historyComplete,false);assert.equal(d.events[0].at,null);assert.equal(d.events[0].actor,null);
});
test('invalid owner and duplicate declarations leave state unchanged',()=>{
 const p=project();reportAnomaly(p,input,at(1));const before=structuredClone(p);
 assert.throws(()=>reportAnomaly(p,input,at(2)));assert.throws(()=>assignAnomaly(p,'M1','unknown',at(2)));assert.deepEqual(p,before);
 assignAnomaly(p,'M1','architecte',at(2));const revision=p.qualityRevision;assignAnomaly(p,'M1','architecte',at(3));assert.equal(p.qualityRevision,revision);
});
test('bad timestamps, forged last state, invalid closure and history chronology blocked',()=>{
 const p=project();reportAnomaly(p,input,at(3));assert.throws(()=>markFixed(p,'M1','Patch',at(2)),/Chronologie/);
 assert.equal(p.anomalies[0].status,'Ouverte');
 markFixed(p,'M1','Patch',at(4));result(p,'Réussi',5,'PV');closeAfterReplay(p,'M1',at(6));
 for(const mutate of [q=>q.anomalies[0].status='Ouverte',q=>q.anomalies[0].tracking.events[2].replayRevision=1,q=>q.anomalies[0].tracking.events[1].at=at(2).at,q=>q.anomalies[0].tracking.events[0].actor=null]){
  const q=structuredClone(p);mutate(q);assert.throws(()=>validateAnomalies(q));
 }
});
test('future replay and stale evidence cannot close anomaly',()=>{
 const p=project();reportAnomaly(p,input,at(1));markFixed(p,'M1','Patch',at(2));p.backlog[0].test={status:'Réussi',evidence:'PV'};
 p.backlog[0].testRevision=p.qualityRevision;assert.throws(()=>closeAfterReplay(p,'M1',at(3)));
 p.backlog[0].testRevision=p.qualityRevision+100;assert.throws(()=>closeAfterReplay(p,'M1',at(3)));
});
test('portfolio counts are isolated by project and ages are honest',()=>{
 const a=project('a'),b=project('b');reportAnomaly(a,input,at(1));assignAnomaly(a,'M1','architecte',at(2));
 b.anomalies=[{...input,priority:'P1',status:'Ouverte',correction:'',fixedAt:null,replayEvidence:''}];
 const s=buildAnomalyPortfolio([a,b],Date.parse(at(4).at));
 assert.equal(s.counts.total,2);assert.equal(s.counts.open,2);assert.equal(s.counts.criticalOpen,1);assert.equal(s.counts.oldestOpenDays,3);assert.equal(s.counts.unknownOpenAge,1);assert.equal(s.counts.unassignedOpen,1);assert.equal(s.counts.legacyHistory,1);
 assert.equal(s.rows[0].id,s.rows[1].id);assert.notEqual(s.rows[0].projectId,s.rows[1].projectId);
 assert.deepEqual(aggregateAnomalyCounts(s.projects.map(p=>p.counts)),s.counts);
 assert.throws(()=>buildAnomalyPortfolio([a,a],Date.parse(at(4).at)));
});
test('summary treats future dates and missing origin as unknown age; snapshot edits do not mutate history',()=>{
 const p=project();reportAnomaly(p,input,at(3));const d=anomalyDetails(p.anomalies[0],Date.parse(at(2).at));assert.equal(d.ageDays,null);d.events[0].state.status='Clôturée';assert.equal(p.anomalies[0].tracking.events[0].state.status,'Ouverte');
});
test('legacy anomaly records and history have no cross-project orphan references',()=>{
 const p=project();reportAnomaly(p,input,at(1));assert.throws(()=>validateAnomalies({...project('other'),backlog:[],anomalies:p.anomalies}));
});
