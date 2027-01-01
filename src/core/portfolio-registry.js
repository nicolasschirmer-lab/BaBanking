// Central source snapshot and local workspace associations. Never imports qualification.
import {normalizeWorkspace,makeProject,createArcanaPilot} from './pilotage.js';
const identifier=v=>typeof v==='string'&&/^[a-z0-9][a-z0-9-]{0,63}$/.test(v);
const text=(v,max=1000)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
const reference=v=>typeof v==='string'&&/^[A-Z0-9][A-Z0-9-]{0,49}$/.test(v);
const safeSource=v=>typeof v==='string'&&/^https:\/\/github\.com\/nicolasschirmer-lab\/(?:BaBanking|nicolas-schirmer-pro|citadel|modelion|sentinelle|atlas|nexus|regula|mercure|factelia)\/(?:issues(?:\/\d+)?|pull\/\d+|blob\/[0-9a-f]{40}\/[A-Za-z0-9_.\/-]+|commit\/[0-9a-f]{40})$/.test(v)&&!v.split('/').some(part=>part==='.'||part==='..');
const safeEvidence=v=>safeSource(v)||typeof v==='string'&&/^https:\/\/github\.com\/nicolasschirmer-lab\/(?:BaBanking|nicolas-schirmer-pro|citadel|modelion|sentinelle|atlas|nexus|regula|mercure|factelia)\/actions\/runs\/\d+$/.test(v);
const normalizeName=v=>v.normalize('NFKD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim().replace(/\s+/g,' ');
export function validateRegistry(registry){
 if(!registry||registry.schemaVersion!==1||!Number.isSafeInteger(registry.revision)||registry.revision<1||typeof registry.observedOn!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(registry.observedOn)||!Number.isFinite(Date.parse(registry.observedOn))||!Array.isArray(registry.projects)||registry.projects.length>500)throw Error('Registre central invalide.');
 const ids=new Set();
 for(const p of registry.projects){
  if(!p||!identifier(p.id)||ids.has(p.id)||!text(p.name,100)||!['documented','to_consolidate'].includes(p.coverage)||!Array.isArray(p.items)||p.items.length>5000||(p.coverage==='documented')!==(p.items.length>0)||!(p.source===null||safeSource(p.source))||(p.coverage==='documented'&&p.source===null))throw Error('Projet du registre invalide.');
  if(p.priorityRank!==undefined&&(!Number.isSafeInteger(p.priorityRank)||p.priorityRank<1))throw Error('Priorité projet invalide.');
  ids.add(p.id);const refs=new Set();
  for(const x of p.items){
   if(!x||!reference(x.ref)||refs.has(x.ref)||!text(x.title)||!text(x.status,300)||!(x.priority===null||['P0','P1','P2','P3'].includes(x.priority))||!safeSource(x.source)||(x.criteria!==undefined&&!text(x.criteria))||(x.sourceMissing!==undefined&&x.sourceMissing!==true)||(x.sourceMissing===true&&!text(x.lastSourceStatus,300)))throw Error('Élément du registre invalide.');
   if(x.evidence!==undefined&&!safeEvidence(x.evidence))throw Error('Preuve invalide.');
   if(x.roadmapSprint!==undefined&&(!Number.isSafeInteger(x.roadmapSprint)||x.roadmapSprint<0))throw Error('Sprint invalide.');
   if(x.roadmapLabel!==undefined&&(typeof x.roadmapLabel!=='string'||!/^(?:R[0-9]{1,3}|S[0-9]{1,3}(?:-S[0-9]{1,3})?|transverse)$/.test(x.roadmapLabel)))throw Error('Libellé de roadmap invalide.');
   if(x.parent!==undefined&&(!reference(x.parent)||x.parent===x.ref))throw Error('Parent invalide.');
   refs.add(x.ref);
  }
  for(const x of p.items)if(x.parent!==undefined&&!refs.has(x.parent))throw Error('Parent absent.');
 }
 return registry;
}
export function localRegistryId(p){return p.registryId??(p.pilot==='ARCANA-QUIZ-001'?'arcana-quiz':null);}
function linkedById(db,registry){
 const links=new Map(),catalogIds=new Set(registry.projects.map(p=>p.id));
 for(const p of db.projects){
  const k=localRegistryId(p);
  if(k===null)continue;
  if(!identifier(k)||!catalogIds.has(k)||links.has(k)||p.pilot==='ARCANA-QUIZ-001'&&k!=='arcana-quiz')throw Error('Rattachement local incohérent : vérifiez les données avant toute modification.');
  links.set(k,p);
 }
 return links;
}
export function portfolioView(db,registry){
 validateRegistry(registry);const workspace=normalizeWorkspace(db),links=linkedById(workspace,registry);
 return registry.projects.map(p=>({...structuredClone(p),localProjectId:links.get(p.id)?.id??null,localItemCount:links.get(p.id)?.backlog.length??null}));
}
function prepared(db,registry,registryId){
 validateRegistry(registry);
 const workspace=normalizeWorkspace(db),links=linkedById(workspace,registry);
 const item=registry.projects.find(p=>p.id===registryId);
 if(!item)throw Error('Projet absent du registre.');
 return {workspace:structuredClone(workspace),item:{name:item.name,localProjectId:links.get(registryId)?.id??null}};
}
export function associateProject(db,registry,registryId,localProjectId){
 const {workspace,item}=prepared(db,registry,registryId);
 const local=workspace.projects.find(p=>p.id===localProjectId);
 if(!local)throw Error('Projet local introuvable.');
 if(item.localProjectId&&item.localProjectId!==localProjectId)throw Error('Ce projet central est déjà rattaché.');
 if(localRegistryId(local)&&localRegistryId(local)!==registryId)throw Error('Ce projet local appartient déjà à un autre projet central.');
 if(normalizeName(local.name)!==normalizeName(item.name)&&localRegistryId(local)!==registryId)throw Error('Les noms des projets ne correspondent pas. Aucun rattachement effectué.');
 local.registryId=registryId;workspace.active=local.id;
 linkedById(workspace,registry);
 return workspace;
}
export function createRegisteredProject(db,registry,registryId,newId){
 const {workspace,item}=prepared(db,registry,registryId);
 if(item.localProjectId)throw Error('Le projet central dispose déjà d’un espace local.');
 if(workspace.projects.some(p=>normalizeName(p.name)===normalizeName(item.name)))throw Error('Un projet local du même nom existe. Sélectionnez-le puis rattachez-le.');
 if(!text(newId,100)||workspace.projects.some(p=>p.id===newId))throw Error('Identifiant local invalide ou dupliqué.');
 // ARCANA already has a verified local seed; reuse it instead of creating a second pilot.
 let local;
 if(registryId==='arcana-quiz')local=createArcanaPilot(workspace,newId);
 else {local=makeProject(item.name,newId);workspace.projects.push(local);}
 local.registryId=registryId;workspace.active=local.id;
 linkedById(workspace,registry);
 return workspace;
}
