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
test('Candidat R87 — source exacte et aucun verdict hérité',()=>{
 if(portfolioRegistry.revision!==87)return;
 const rows=portfolioRegistry.projects.find(p=>p.id==='sentinelle').items.filter(i=>i.ref.startsWith('SEN-CTX-'));
 for(const i of rows){assert.equal(i.source,'https://github.com/nicolasschirmer-lab/sentinelle/blob/4babb8a20312394d3a642bc691b3bb9e12697500/backlog/contextual-qualification.json');assert.equal(i.status,'Validé dans son principe — à réaliser et qualifier');assert.equal(i.evidence,undefined);}
 assert.equal(portfolioRegistry.projects.length,21);
 assert.equal(portfolioRegistry.projects.reduce((n,p)=>n+p.items.length,0),746);
});
