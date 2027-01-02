import test from 'node:test';
import assert from 'node:assert/strict';
import {portfolioRegistry} from '../data/portfolio-registry.js';
import {validateRegistry,portfolioView,associateProject,createRegisteredProject,localRegistryId} from '../src/core/portfolio-registry.js';
import {makeProject,createArcanaPilot,addItem,qualify} from '../src/core/pilotage.js';
const empty=()=>({projects:[],active:null});
const r=()=>structuredClone(portfolioRegistry);
test('published catalog validates and every documented project has source references',()=>{validateRegistry(portfolioRegistry);const rows=portfolioView(empty(),portfolioRegistry);for(const id of ['regula','maestro','ba-banking','sentinelle','arcana-quiz'])assert.ok(rows.some(p=>p.id===id&&p.items.length>0));assert.equal(rows.length,portfolioRegistry.projects.length);assert.equal(rows.reduce((n,p)=>n+p.items.length,0),portfolioRegistry.projects.reduce((n,p)=>n+p.items.length,0));});
test('source duplicate project, references, malicious link and invalid coverage refused',()=>{for(const modify of [x=>x.projects.push(x.projects[0]),x=>x.projects[0].items.push(x.projects[0].items[0]),x=>x.projects[0].items[0].source='javascript:alert(1)',x=>x.projects[0].coverage='to_consolidate',x=>x.projects[0].source=null]){const x=r();modify(x);assert.throws(()=>validateRegistry(x));}});
test('read-only view detached, preserves source priority and status',()=>{const v=portfolioView(empty(),portfolioRegistry);const first=v.find(p=>p.id==='regula').items[0];first.status='faux';first.priority='P3';const v2=portfolioView(empty(),portfolioRegistry);assert.notEqual(v2.find(p=>p.id==='regula').items[0].status,'faux');});
test('create linked workspace without fake local requirements or qualification',()=>{const before=empty(),next=createRegisteredProject(before,portfolioRegistry,'regula','loc-1');assert.equal(before.projects.length,0);assert.equal(next.active,'loc-1');assert.equal(next.projects[0].registryId,'regula');assert.equal(next.projects[0].backlog.length,0);assert.equal(qualify(next.projects[0].backlog).qualified,false);assert.equal(portfolioView(next,portfolioRegistry).find(p=>p.id==='regula').items.length,portfolioRegistry.projects.find(p=>p.id==='regula').items.length);});
test('existing workspace docs and local results unchanged by linking',()=>{const db={projects:[makeProject('Regula','l1'),makeProject('Autre','l2')],active:'l2'};db.projects[0].docs.Besoins='existing content';addItem(db,'l1',{ref:'LOCAL-01',title:'Test local',criteria:'Condition',priority:'P1',dependsOn:[]});const before=structuredClone(db),next=associateProject(db,portfolioRegistry,'regula','l1');assert.deepEqual(db,before);assert.equal(next.active,'l1');assert.deepEqual(next.projects[0].docs,before.projects[0].docs);assert.deepEqual(next.projects[0].backlog,before.projects[0].backlog);assert.deepEqual(next.projects[1],before.projects[1]);});
test('duplicate local names must explicitly attach, not create another project',()=>{const db={projects:[makeProject('  REGULA ','l1')],active:'l1'};assert.throws(()=>createRegisteredProject(db,portfolioRegistry,'regula','l2'),/même nom/);assert.equal(associateProject(db,portfolioRegistry,'regula','l1').projects[0].registryId,'regula');});
test('different project name cannot attach or change existing association',()=>{const a=createRegisteredProject(empty(),portfolioRegistry,'regula','l1');assert.throws(()=>associateProject(a,portfolioRegistry,'maestro','l1'));assert.throws(()=>associateProject({projects:[makeProject('Cash Control','id')],active:'id'},portfolioRegistry,'regula','id'),/noms/);});
test('duplicate local links rejected and collision leaves original untouched',()=>{const db={projects:[makeProject('Regula','l1'),makeProject('Regula','l2')],active:'l2'};db.projects[0].registryId='regula';assert.throws(()=>associateProject(db,portfolioRegistry,'regula','l2'));db.projects[1].registryId='regula';assert.throws(()=>portfolioView(db,portfolioRegistry));});
test('association repeat is idempotent and survives JSON reload',()=>{const a=createRegisteredProject(empty(),portfolioRegistry,'maestro','l1');const b=associateProject(JSON.parse(JSON.stringify(a)),portfolioRegistry,'maestro','l1');assert.deepEqual(b,a);assert.equal(portfolioView(b,r()).find(p=>p.id==='maestro').localProjectId,'l1');assert.throws(()=>createRegisteredProject(b,portfolioRegistry,'maestro','l2'));});
test('ARCANA uses existing pilot rather than duplicating',()=>{const db=empty();createArcanaPilot(db,'pilot');assert.equal(localRegistryId(db.projects[0]),'arcana-quiz');assert.equal(portfolioView(db,r()).find(p=>p.id==='arcana-quiz').localProjectId,'pilot');assert.throws(()=>createRegisteredProject(db,r(),'arcana-quiz','other'));const a=createRegisteredProject(empty(),r(),'arcana-quiz','new');assert.equal(a.projects[0].backlog.length,7);assert.equal(qualify(a.projects[0].backlog).qualified,false);});
test('new catalog revision can update source items without touching local workspace',()=>{const a=createRegisteredProject(empty(),r(),'regula','l1'),before=structuredClone(a),next=r();next.revision++;next.projects.find(p=>p.id==='regula').items.pop();assert.equal(portfolioView(a,next).find(p=>p.id==='regula').items.length,portfolioRegistry.projects.find(p=>p.id==='regula').items.length-1);assert.deepEqual(a,before);});
test('unlinked ideas stay marked to consolidate and creation never fabricates items',()=>{const catalog=r(),c=catalog.projects.find(x=>x.id==='cash-control');c.items=[];c.coverage='to_consolidate';c.source=null;const a=createRegisteredProject(empty(),catalog,'cash-control','l1');const p=portfolioView(a,catalog).find(p=>p.id==='cash-control');assert.equal(p.coverage,'to_consolidate');assert.equal(p.items.length,0);assert.equal(p.localItemCount,0);});

test('Citadel candidate references retain immutable evidence, sprint zero and hierarchy',()=>{
 const catalog=r(),p=catalog.projects.find(x=>x.id==='citadel'),item=p.items.find(x=>x.ref==='CIT-002');
 assert.equal(p.priorityRank,1);assert.equal(item.roadmapSprint,0);
 assert.equal(item.parent,'ARCH-2027-001');
 assert.match(item.source,/\/citadel\/blob\/[0-9a-f]{40}\//);
 const originalRefs=['ARCH-2027-001',...Array.from({length:48},(_,i)=>'CIT-'+String(i+1).padStart(3,'0'))];
 for(const ref of originalRefs)assert.ok(p.items.some(x=>x.ref===ref),ref);
 assert.equal(validateRegistry(catalog),catalog);
 for(const modify of [p=>p.priorityRank=0,p=>p.items[1].roadmapSprint=-1,p=>p.items[1].parent='UNKNOWN',p=>p.items[1].parent=p.items[1].ref,p=>p.items[1].source='https://github.com/nicolasschirmer-lab/citadel/tree/migration/backlog',p=>p.items[1].source='https://github.com/other/citadel/issues/1']){
  const x=r();modify(x.projects.find(p=>p.id==='citadel'));assert.throws(()=>validateRegistry(x));
 }
});

test('MODELION S0 uses immutable independent verdict without claiming fusion',()=>{
 const catalog=r(),p=catalog.projects.find(x=>x.id==='modelion');
 const originalRefs=['MOD-EPIC-001',...Array.from({length:14},(_,i)=>'MOD-'+String(i+1).padStart(3,'0')),...Array.from({length:5},(_,i)=>'MOD-ANO-'+String(i+1).padStart(3,'0'))];
 const scoped=originalRefs.map(ref=>p.items.find(x=>x.ref===ref));
 assert.ok(scoped.every(Boolean));assert.equal(scoped.filter(x=>x.roadmapSprint===0).length,13);
 assert.equal(p.items.filter(x=>x.ref.startsWith('MOD-ANO-')&&x.roadmapSprint===0).length,4);
 assert.ok(p.items.filter(x=>x.ref.startsWith('MOD-ANO-')&&x.roadmapSprint===0).every(x=>x.status.startsWith('Clôturée techniquement')));
 assert.ok(scoped.filter(x=>x.roadmapSprint===0).every(x=>/\/sentinelle\/blob\/[0-9a-f]{40}\/docs\/MODELION-S0-VERDICT.md$/.test(x.source)));
 assert.ok(scoped.filter(x=>x.roadmapSprint>0).every(x=>/\/modelion\/blob\/[0-9a-f]{40}\/backlog\/modelion.json$/.test(x.source)));
 assert.equal(p.items.find(x=>x.ref==='MOD-008').status,'Qualifié techniquement S0 — non fusionné');
 assert.ok(p.items.filter(x=>!originalRefs.includes(x.ref)).every(x=>!x.status.startsWith('Qualifié techniquement S0')));
 assert.equal(validateRegistry(catalog),catalog);
 p.items[0].source='https://github.com/nicolasschirmer-lab/modelion/blob/main/backlog/modelion.json';
 assert.throws(()=>validateRegistry(catalog));
});

test('Sentinelle pilot evidence is linked with scoped qualification and no fusion',()=>{
 const catalog=r(),p=catalog.projects.find(x=>x.id==='modelion'),s=catalog.projects.find(x=>x.id==='sentinelle');
 assert.match(p.items.find(x=>x.ref==='MOD-008').evidence,/\/sentinelle\/actions\/runs\/\d+$/);
 assert.equal(p.items.find(x=>x.ref==='MOD-008').status,'Qualifié techniquement S0 — non fusionné');
 assert.ok(s.items.find(x=>x.ref==='SNT-03').evidence);
 const item=p.items[0];item.source='https://github.com/nicolasschirmer-lab/sentinelle/blob/52c27f7521687af77317d3f5004ee67665d987a9/docs/MODELION-REC.md';assert.equal(validateRegistry(catalog),catalog);
 item.source='https://github.com/nicolasschirmer-lab/sentinelle/blob/main/docs/MODELION-REC.md';assert.throws(()=>validateRegistry(catalog));
});

test('MODELION S1 diagram candidate does not inherit S0 qualification',()=>{
 const p=r().projects.find(p=>p.id==='modelion');const mod=p.items.find(x=>x.ref==='MOD-009');
 assert.equal(mod.roadmapSprint,1);assert.equal(mod.status,'Développé en branche S1 — qualification en attente');
 assert.match(mod.source,/\/modelion\/blob\/[0-9a-f]{40}\/backlog\/modelion.json$/);
 assert.equal(p.items.find(x=>x.ref==='MOD-010').status,'À réaliser — proposition technique');
 assert.equal(p.items.find(x=>x.ref==='MOD-ANO-005').status,'Corrigée en branche — vérification indépendante en attente');
 assert.equal(p.items.filter(x=>x.status==='Qualifié techniquement S0 — non fusionné').length,8);
});

test('Atlas et Nexus: références immuables admises, branches mutables et dépôts inconnus refusés',()=>{
 const x=r();const item=x.projects[0].items[0];const sha='a'.repeat(40);
 for(const repo of ['atlas','nexus','regula','mercure','factelia']){
  item.source='https://github.com/nicolasschirmer-lab/'+repo+'/blob/'+sha+'/README.md';
  item.evidence='https://github.com/nicolasschirmer-lab/'+repo+'/actions/runs/123';
  assert.doesNotThrow(()=>validateRegistry(x));
  item.source='https://github.com/nicolasschirmer-lab/'+repo+'/commit/'+sha;
  assert.doesNotThrow(()=>validateRegistry(x));
  item.source='https://github.com/nicolasschirmer-lab/'+repo+'/blob/main/README.md';
  assert.throws(()=>validateRegistry(x));
 }
 item.source='https://github.com/nicolasschirmer-lab/unknown/blob/'+sha+'/README.md';assert.throws(()=>validateRegistry(x));
 item.source='https://github.com/nicolasschirmer-lab/atlas/blob/'+sha+'/README.md';item.evidence='https://github.com/nicolasschirmer-lab/unknown/actions/runs/123';assert.throws(()=>validateRegistry(x));
});

test('new portfolio sources and qualitative roadmap labels remain traceable',()=>{
 const x=r(),f=x.projects.find(p=>p.id==='factelia');
 assert.equal(f.coverage,'documented'); assert.match(f.source,/factelia\/blob\/[0-9a-f]{40}\/backlog\/factelia.json$/);
 for(const i of f.items) assert.match(i.source,/factelia\/blob\/[0-9a-f]{40}\//);
 const regula=x.projects.find(p=>p.id==='regula');
 assert.equal(regula.items.find(i=>i.ref==='REG-ANG-009').roadmapLabel,'S1-S2');
 assert.equal(regula.items.find(i=>i.ref==='REG-ANG-010').roadmapLabel,'transverse');
 const evidence=regula.items.find(i=>i.ref==='REG-ANG-003');
 assert.match(evidence.evidence,/regula\/actions\/runs\/\d+$/);assert.match(evidence.auditAcceptance,/archive verification not independently established/);
 assert.equal(validateRegistry(x),x);
 for(const value of ['S-1','branch/main','',0,null]){const bad=r();bad.projects[0].items[0].roadmapLabel=value;assert.throws(()=>validateRegistry(bad));}
 const bad=r();bad.projects[0].items[0].roadmapSprint='S0';assert.throws(()=>validateRegistry(bad));
});

// R86: prevent registry convergence from silently dropping the professional site increment.
test('NS Banking site increment survives registry convergence with immutable evidence',()=>{
 const p=r().projects.find(x=>x.id==='site-professionnel');
 for(const ref of ['PRO-BRAND-01','PRO-BRAND-03','PRO-BRAND-04','PRO-BRAND-05']){
  const item=p.items.find(x=>x.ref===ref);assert.ok(item,ref);
  assert.match(item.source,/\/nicolas-schirmer-pro\/blob\/[0-9a-f]{40}\//);
  assert.match(item.evidence,/\/nicolas-schirmer-pro\/actions\/runs\/\d+$/);
 }
 assert.equal(validateRegistry(r()).projects.length,portfolioRegistry.projects.length);
});
