export const KEY='ba-banking-assistant-v1';
export const LEGACY='ba-banking-assistant-v02';
export const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
export const createProject=(name,client='',domain='Crédit')=>({id:uid(),name,client,domain,createdAt:new Date().toISOString(),workshop:{},requirements:[],model:{kind:'BPMN',title:'',source:''},tests:[],tasks:[]});
export const blank=()=>({version:1,activeProject:null,projects:[]});
export function normalize(raw){
 if(!raw||typeof raw!=='object'||!Array.isArray(raw.projects))throw Error('Structure de sauvegarde invalide.');
 if(raw.version===1){
  const projects=raw.projects.map(p=>{
   if(!p||typeof p.name!=='string')throw Error('Projet invalide.');
   const base=createProject(p.name,String(p.client||''),String(p.domain||'Crédit'));
   const arr=(x)=>Array.isArray(x)?x.filter(a=>a&&typeof a==='object').map(a=>({...a,id:String(a.id||uid())})):[];
   return {...base,id:String(p.id||base.id),createdAt:String(p.createdAt||base.createdAt),workshop:p.workshop&&typeof p.workshop==='object'?Object.fromEntries(Object.entries(p.workshop).map(([k,v])=>[k,String(v??'')])):{},requirements:arr(p.requirements),model:{kind:['BPMN','UML'].includes(p.model?.kind)?p.model.kind:'BPMN',title:String(p.model?.title||''),source:String(p.model?.source||'')},tests:arr(p.tests),tasks:arr(p.tasks)};
  });
  if(new Set(projects.map(p=>p.id)).size!==projects.length)throw Error('Identifiants de projets en double.');
  return {version:1,activeProject:projects.some(p=>p.id===raw.activeProject)?raw.activeProject:projects[0]?.id||null,projects};
 }
 // v0.2 original : projects, tasks and requirements were independent arrays.
 if(!Array.isArray(raw.tasks)||!Array.isArray(raw.requirements))throw Error('Version de sauvegarde non reconnue.');
 const projects=raw.projects.filter(p=>p&&typeof p.name==='string').map(p=>({...createProject(p.name,p.client||''),id:String(p.id||uid()),tasks:[]}));
 for(const t of raw.tasks){let p=projects.find(p=>p.id===String(t.project));if(!p){p=projects.find(p=>p.name==='Import v0.2');if(!p){p=createProject('Import v0.2');projects.push(p)}}p.tasks.push({...t,id:String(t.id||uid())})}
 if(raw.requirements.length){let p=projects.find(p=>p.name==='Import v0.2');if(!p){p=createProject('Import v0.2');projects.push(p)}p.requirements=raw.requirements.map((r,i)=>({...r,id:String(r.id||uid()),ref:r.ref||'EXG-'+String(i+1).padStart(3,'0'),priority:r.priority||'Moyenne'}))}
 return {version:1,activeProject:projects[0]?.id||null,projects};
}
export function getActive(state){return state.projects.find(p=>p.id===state.activeProject)||null}
export function load(storage=localStorage){try{let v=storage.getItem(KEY);if(v)return normalize(JSON.parse(v));v=storage.getItem(LEGACY);return v?normalize(JSON.parse(v)):blank()}catch(e){throw new Error('Impossible de charger la sauvegarde. Les données originales sont conservées.',{cause:e})}}
export function save(state,storage=localStorage){storage.setItem(KEY,JSON.stringify(state))}
export function addProject(state,project){state.projects.push(project);state.activeProject=project.id;return project}
export function nextRef(list,prefix){const used=new Set(list.map(x=>x.ref));let i=1;while(used.has(prefix+'-'+String(i).padStart(3,'0')))i++;return prefix+'-'+String(i).padStart(3,'0')}
export function backup(state){return JSON.stringify({...state,exportedAt:new Date().toISOString()},null,2)}
