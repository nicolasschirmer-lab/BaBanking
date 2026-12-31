import {normalizeQuality,touch,afterResult} from './quality-records.js';
// Pilotage local : aucune écriture inter-projet, décision calculée à chaque lecture.
import {isNonEmptyString as nonempty} from './validation-primitives.js';
export const statuses=['À faire','En cours','Terminé'];
export const results=['À exécuter','Réussi','Échec','Bloqué'];
export const priorities=['P1','P2','P3'];
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const refPattern=/^[A-Z0-9][A-Z0-9-]{0,49}$/;
export function validateBacklog(items){
 if(!Array.isArray(items))throw Error('Backlog invalide.');
 const refs=new Set();
 for(const x of items){
  if(!record(x)||typeof x.ref!=='string'||!refPattern.test(x.ref)||!nonempty(x.title)||!nonempty(x.criteria)||!priorities.includes(x.priority)||!statuses.includes(x.status)||!Array.isArray(x.dependsOn)||!x.dependsOn.every(r=>typeof r==='string'&&refPattern.test(r))||new Set(x.dependsOn).size!==x.dependsOn.length||!record(x.test)||!results.includes(x.test.status)||typeof x.test.evidence!=='string'||(x.test.status==='Réussi'&&!nonempty(x.test.evidence)))throw Error('Exigence ou résultat invalide.');
  if(refs.has(x.ref))throw Error('Référence en double : '+x.ref);refs.add(x.ref);
 }
 const byRef=new Map(items.map(x=>[x.ref,x])),visiting=new Set(),visited=new Set();
 function visit(r){if(visiting.has(r))throw Error('Dépendance cyclique : '+r);if(visited.has(r))return;visiting.add(r);for(const d of byRef.get(r).dependsOn){if(!byRef.has(d))throw Error('Dépendance orpheline : '+d);visit(d)}visiting.delete(r);visited.add(r)}
 for(const r of refs)visit(r);
 return items;
}
export function normalizeWorkspace(raw){
 if(!record(raw)||!Array.isArray(raw.projects))throw Error('Sauvegarde invalide.');
 const seen=new Set();
 const projects=raw.projects.map(p=>{
  if(!record(p)||!nonempty(p.id)||!nonempty(p.name)||!record(p.docs)||seen.has(p.id))throw Error('Projet invalide ou identifiant en double.');
  seen.add(p.id);const items=p.backlog===undefined?[]:p.backlog;
  validateBacklog(items);
  return normalizeQuality({...p,backlog:items});
 });
 return {...raw,projects,active:seen.has(raw.active)?raw.active:null};
}
export function findProject(db,id){const p=db.projects.find(p=>p.id===id);if(!p)throw Error('Projet introuvable.');return p}
export function makeProject(name,id){
 if(!nonempty(name)||!nonempty(id))throw Error('Nom ou identifiant manquant.');
 return {id,name:name.trim(),docs:{},backlog:[],qualityRevision:0,anomalies:[],campaigns:[]};
}
export function addItem(db,id,input){
 const p=findProject(db,id);
 const item={ref:input.ref,title:input.title,criteria:input.criteria,priority:input.priority,dependsOn:input.dependsOn,status:'À faire',test:{status:'À exécuter',evidence:''}};
 const next=[...p.backlog,item];validateBacklog(next);touch(p);p.backlog=next;return item;
}
export function updateItem(db,id,ref,status,testStatus,evidence,meta){
 const p=findProject(db,id);
 if(!p.backlog.some(x=>x.ref===ref))throw Error('Exigence introuvable.');
 const next=p.backlog.map(x=>x.ref===ref?{...x,status,test:{status:testStatus,evidence}}:x);
 validateBacklog(next);const draft={...p};const revision=touch(draft);draft.backlog=next.map(x=>x.ref===ref?{...x,testRevision:revision}:x);afterResult(draft,ref,testStatus,meta);
 p.qualityRevision=draft.qualityRevision;p.backlog=draft.backlog;p.anomalies=draft.anomalies;
}
export function qualify(items){
 try{validateBacklog(items)}catch(e){return {qualified:false,total:0,done:0,passed:0,failed:0,blocked:0,reason:e.message}}
 const total=items.length,done=items.filter(x=>x.status==='Terminé').length,passed=items.filter(x=>x.test.status==='Réussi').length,failed=items.filter(x=>x.test.status==='Échec').length,blocked=items.filter(x=>x.test.status==='Bloqué').length;
 const byRef=new Map(items.map(x=>[x.ref,x]));
 const unresolved=items.filter(x=>x.dependsOn.some(r=>{const d=byRef.get(r);return d.status!=='Terminé'||d.test.status!=='Réussi'})).length;
 const qualified=total>0&&done===total&&passed===total&&failed===0&&blocked===0&&unresolved===0;
 return {qualified,total,done,passed,failed,blocked,unresolved,reason:qualified?'Tous les critères déclarés satisfaits':!total?'Aucune exigence ni recette':failed||blocked?'Tests en échec ou bloqués':unresolved?'Dépendances non validées':'Périmètre ou recette incomplet'};
}
const arcana=[
 ['QUIZ-QR-01','URL permanente et QR code','QR testé sur épreuve imprimée et URL de secours lisible',[]],
 ['QUIZ-QR-02','PWA gratuite sans inscription','Profils locaux multiples utilisables sans inscription',['QUIZ-QR-01']],
 ['QUIZ-QR-03','Passeport, scores et historique','Scores, historique et cartes d’évaluation disponibles',['QUIZ-QR-02']],
 ['QUIZ-QR-04','Radar des univers et modes','Dix univers, badges et trois modes suivis',['QUIZ-QR-03']],
 ['QUIZ-QR-05','Fiches PDF imprimables','Alternative papier autonome et imprimable',[]],
 ['QUIZ-QR-06','Sauvegarde et confidentialité','Export/import restaurable et tests mobiles réussis',['QUIZ-QR-02']],
 ['QUIZ-QR-07','QR dans les règles et le bilan','QR intégré, pagination et coût KDP vérifiés',['QUIZ-QR-01','QUIZ-QR-05']]
];
export function createArcanaPilot(db,id){
 if(db.projects.some(p=>p.pilot==='ARCANA-QUIZ-001'||p.id===id))throw Error('Pilote déjà présent ou identifiant en double.');
 const p=makeProject('ARCANA Quiz',id);
 p.pilot='ARCANA-QUIZ-001';
 for(const [ref,title,criteria,dependsOn] of arcana)addItem({projects:[p]},id,{ref,title,criteria,dependsOn,priority:'P1'});
 db.projects.push(p);db.active=p.id;return p;
}

