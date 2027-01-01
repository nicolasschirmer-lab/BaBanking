import test from 'node:test';
import assert from 'node:assert/strict';
import {reportAnomaly,markFixed,recordRequirementReplay,closeAfterReplay,validateAnomalies} from '../src/core/anomaly-registry.js';
const meta={at:'2026-12-31T10:00:00.000Z',actor:'test'};
function fixture(){
 const p={id:'demo',qualityRevision:0,backlog:[{ref:'REQ-1',status:'En cours',test:{status:'À exécuter',evidence:''}}],anomalies:[]};
 reportAnomaly(p,{id:'ANO-1',ref:'REQ-1',priority:'P1',title:'Erreur'},meta);markFixed(p,'ANO-1','Correction',meta);return p;
}
test('replay updates evidence and not delivery status; closure requires a separate action',()=>{
 const p=fixture(),rev=p.qualityRevision;
 assert.equal(recordRequirementReplay(p,'ANO-1',{status:'Réussi',evidence:'report'},meta),rev+1);
 assert.equal(p.backlog[0].status,'En cours');assert.equal(p.anomalies[0].status,'À rejouer');
 closeAfterReplay(p,'ANO-1',meta);assert.equal(p.anomalies[0].status,'Clôturée');validateAnomalies(p);
});
test('failed replay reopens original and creates automatic anomaly',()=>{
 const p=fixture();recordRequirementReplay(p,'ANO-1',{status:'Échec',evidence:'report'},meta);
 assert.equal(p.anomalies[0].status,'Ouverte');assert.equal(p.anomalies[1].id,'AUTO-REQ-1');validateAnomalies(p);
});
test('invalid replay leaves the project unchanged',()=>{
 const p=fixture(),before=structuredClone(p);
 assert.throws(()=>recordRequirementReplay(p,'ANO-1',{status:'Réussi',evidence:' '},meta));
 assert.throws(()=>recordRequirementReplay(p,'ANO-1',{status:'Échec',evidence:'x'},{...meta,at:'2025-01-01T00:00:00.000Z'}));
 assert.deepEqual(p,before);
});
