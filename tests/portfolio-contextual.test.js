import test from 'node:test';
import assert from 'node:assert/strict';
import {portfolioRegistry} from '../data/portfolio-registry.js';
import {validateRegistry} from '../src/core/portfolio-registry.js';

test('SEN-CTX — 40 références uniques, priorités et source immuable',()=>{
 const rows=portfolioRegistry.projects.find(p=>p.id==='sentinelle').items.filter(i=>i.ref.startsWith('SEN-CTX-'));
 assert.deepEqual(rows.map(i=>i.ref).sort(),Array.from({length:40},(_,i)=>'SEN-CTX-'+String(i+1).padStart(3,'0')));
 assert.deepEqual(rows.filter(i=>i.priority==='P1').map(i=>i.ref).sort(),['SEN-CTX-007','SEN-CTX-008','SEN-CTX-011','SEN-CTX-019']);
 assert.equal(rows.filter(i=>i.priority==='P0').length,36);
 for(const i of rows){assert.match(i.source,/\/sentinelle\/blob\/[0-9a-f]{40}\/backlog\/contextual-qualification\.json$/);assert.ok(i.criteria);assert.ok(Number.isInteger(i.roadmapSprint));}
 validateRegistry(portfolioRegistry);
});
test('Candidats R87/R88/R89/R90/R91/R92 — sources exactes, avancement local sans verdict hérité',()=>{
 if(![87,88,89,90,91,92].includes(portfolioRegistry.revision))return;
 const rows=portfolioRegistry.projects.find(p=>p.id==='sentinelle').items.filter(i=>i.ref.startsWith('SEN-CTX-'));
 const privacy=new Set(['SEN-CTX-023','SEN-CTX-024','SEN-CTX-027']);
 const fingerprint=new Set(['SEN-CTX-001','SEN-CTX-003','SEN-CTX-013']);
 const lifecycle=new Set(['SEN-CTX-034','SEN-CTX-035','SEN-CTX-036','SEN-CTX-040']);
 for(const i of rows){
  const updatedPrivacy=portfolioRegistry.revision>=88&&privacy.has(i.ref);
  const updatedFingerprint=portfolioRegistry.revision>=89&&fingerprint.has(i.ref);
  const updatedLifecycle=portfolioRegistry.revision>=90&&lifecycle.has(i.ref);
  const updated=updatedPrivacy||updatedFingerprint||updatedLifecycle;
  const sha=updatedPrivacy?'e8aa16eb8fbe014070e896ef4f6c63219ba86eaa':updatedFingerprint?'eeb3b6589f3dc489189659bac7eba3d56dcf4fb3':updatedLifecycle?'ace4d18b46d4ab3b615bcf381353b6297ab937c9':'4babb8a20312394d3a642bc691b3bb9e12697500';
  const trust=new Set(['SEN-CTX-020','SEN-CTX-023','SEN-CTX-027','SEN-CTX-033','SEN-CTX-034','SEN-CTX-036','SEN-CTX-038','SEN-CTX-040']);
  if(portfolioRegistry.revision===92&&trust.has(i.ref)){
   assert.equal(i.source,'https://github.com/nicolasschirmer-lab/sentinelle/blob/1b865adb83c8e349bf896bda52f52a70c661381b/backlog/contextual-qualification.json');
   assert.equal(i.status,i.roadmapSprint===0?'S0 PASS synthétique historique — candidat correctif S1 testé, recette distincte requise':'Contribution S1 synthétique testée — PBI non achevé, qualification requise');
   assert.match(i.auditAcceptance,/178\/178 tests de développement, recette distincte non exécutée, NO_GO exploitation/);
   assert.equal(i.evidence,i.roadmapSprint===0?'https://github.com/nicolasschirmer-lab/sentinelle/blob/c9861a8fe2dc9d52cd203dc316744c084081762e/docs/qualification/SEN-CTX-S0-rec-verdict.md':undefined);
   continue;
  }
  assert.equal(i.source,'https://github.com/nicolasschirmer-lab/sentinelle/blob/'+sha+'/backlog/contextual-qualification.json');
  if(portfolioRegistry.revision>=91&&updated){
   assert.equal(i.status,'Recette synthétique séparée PASS — revue indépendante et intégration réelle restantes');
   assert.equal(i.evidence,'https://github.com/nicolasschirmer-lab/sentinelle/blob/c9861a8fe2dc9d52cd203dc316744c084081762e/docs/qualification/SEN-CTX-S0-rec-verdict.md');
   assert.match(i.auditAcceptance,/PASS_SYNTHETIC_S0_SCOPE.*NO_GO exploitation/);
   continue;
  }
  assert.equal(i.status,updated?'Prototype local testé — qualification indépendante à réaliser':'Validé dans son principe — à réaliser et qualifier');
  assert.equal(i.evidence,undefined);
 }
 assert.equal(portfolioRegistry.projects.length,21);
 assert.equal(portfolioRegistry.projects.reduce((n,p)=>n+p.items.length,0),746);
});
