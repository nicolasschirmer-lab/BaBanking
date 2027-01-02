import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {makeProject,addItem,updateItem,normalizeWorkspace} from '../src/core/pilotage.js';
import {reportAnomaly,assignAnomaly,markFixed,closeAfterReplay} from '../src/core/quality-records.js';
import {renderAnomalyOverview,renderAnomalyTracking} from '../anomaly-ui.js';
const at=day=>({at:`2026-12-${String(day).padStart(2,'0')}T00:00:00.000Z`,actor:'local'});
const create=()=>{const p=makeProject('BA','ba'),q=makeProject('Regula','regula'),db={projects:[p,q],active:'ba'};for(const id of ['ba','regula'])addItem(db,id,{ref:'R-1',title:'R',criteria:'C',priority:'P1',dependsOn:[]});return {p,q,db};};
class Element{
 constructor(tag){this.tagName=tag;this.textContent='';this.value='';this.children=[];this.dataset={};}
 append(...nodes){this.children.push(...nodes);}
 replaceChildren(...nodes){this.children=nodes;}
}
const doc={createElement:tag=>new Element(tag)};
const walk=n=>[n,...n.children.flatMap(walk)],text=n=>walk(n).map(x=>x.textContent).join(' ');
test('BA save/restore keeps assignment and events; stale clock failure is atomic',()=>{
 const {p,db}=create();updateItem(db,'ba','R-1','En cours','Échec','KO',at(3));assignAnomaly(p,'AUTO-R-1','architecte',at(4));
 const before=structuredClone(db);assert.throws(()=>updateItem(db,'ba','R-1','En cours','Échec','KO2',at(2)),/Chronologie/);assert.deepEqual(db,before);
 const restored=normalizeWorkspace(JSON.parse(JSON.stringify(db)));assert.deepEqual(restored,db);
});
test('BA lifecycle delegates to common engine; fresh test after fix is mandatory',()=>{
 const {p,db}=create();reportAnomaly(p,{id:'m',ref:'R-1',title:'Erreur',priority:'P1'},at(1));markFixed(p,'m','Patch',at(2));assert.throws(()=>closeAfterReplay(p,'m',at(3)));updateItem(db,'ba','R-1','Terminé','Réussi','PV',at(3));closeAfterReplay(p,'m',at(4));assert.equal(p.anomalies[0].status,'Clôturée');assert.equal(p.anomalies[0].tracking.events.at(-1).replayRevision,p.backlog[0].testRevision);
});
test('local cross-project screen filters and opens the correct project',()=>{
 const {p,q,db}=create();reportAnomaly(p,{id:'m',ref:'R-1',title:'Erreur BA',priority:'P1'},at(1));reportAnomaly(q,{id:'m',ref:'R-1',title:'Erreur Regula',priority:'P2'},at(1));
 const host=new Element('main'),opened=[];renderAnomalyOverview(host,db,id=>opened.push(id),{document:doc,asOfMs:Date.parse(at(3).at)});
 assert.match(text(host),/2 non clôturée/);assert.match(text(host),/Erreur BA/);assert.match(text(host),/Erreur Regula/);
 const [projectFilter,statusFilter,priorityFilter]=walk(host).filter(x=>x.tagName==='select');
 priorityFilter.value='P2';priorityFilter.onchange();assert.doesNotMatch(text(host),/Erreur BA/);assert.match(text(host),/Erreur Regula/);
 walk(host).find(x=>x.textContent==='Ouvrir le projet').onclick();assert.deepEqual(opened,['regula']);
 projectFilter.value='ba';projectFilter.onchange();assert.doesNotMatch(text(host),/Erreur Regula/);
 statusFilter.value='Clôturée';statusFilter.onchange();assert.match(text(host),/0 anomalie\(s\) affichée/);
});
test('local anomaly card can assign responsibility and shows history',()=>{
 const {p}=create();reportAnomaly(p,{id:'m',ref:'R-1',title:'Erreur',priority:'P1'},at(1));
 const card=new Element('article');let saved=0;
 renderAnomalyTracking(card,p,p.anomalies[0],()=>saved++,fn=>fn(),{document:doc,asOfMs:Date.parse(at(3).at)});
 const owner=walk(card).find(x=>x.tagName==='select');owner.value='eclaireur';
 walk(card).find(x=>x.textContent==='Enregistrer l’affectation').onclick();assert.equal(saved,1);assert.equal(p.anomalies[0].tracking.events.at(-1).state.assignee,'eclaireur');
 assert.match(text(card),/Historique des actions/);
});
test('offline cache includes shared anomaly engine and UI',async()=>{
 let handler,promise,assets;
 runInNewContext(readFileSync(new URL('../service-worker.js',import.meta.url),'utf8'),{self:{addEventListener:(name,fn)=>{if(name==='install')handler=fn;}},caches:{open:async()=>({addAll:async paths=>{assets=paths;}})}});
 handler({waitUntil:p=>{promise=p;}});await promise;
 for(const p of ['./anomaly-ui.js','./src/core/anomaly-registry.js'])assert.ok(assets.includes(p));
});
