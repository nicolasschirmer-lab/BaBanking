import {validateMetadata} from './project-metadata.ts';
export interface Project {id:string;name:string;docs:Record<string,unknown>;[key:string]:unknown}
export interface ProjectState {projects:Project[];active:string|null;[key:string]:unknown}
const KEY='ba-v2';
export class ProjectStore {
 constructor(private readonly storage:Pick<Storage,'getItem'|'setItem'>){}
 read():ProjectState {
 const raw=this.storage.getItem(KEY);
 if(raw===null)return {projects:[],active:null};
 const s=JSON.parse(raw) as ProjectState;
 if(!s||!Array.isArray(s.projects)||s.projects.some(p=>!p||typeof p.id!=='string'||!p.id||typeof p.name!=='string'||!p.docs||typeof p.docs!=='object'||Array.isArray(p.docs))||new Set(s.projects.map(p=>p.id)).size!==s.projects.length)throw new Error('Données historiques invalides : aucune modification autorisée.');
 if(s.active!==null&&s.active!==''&&!s.projects.some(p=>p.id===s.active))throw new Error('Projet actif historique invalide.');
 return {...s,active:s.active||null};
 }
 create(name:string):ProjectState {
 name=name.trim();if(!name)throw new Error('Le nom du projet est obligatoire.');
 const s=this.read();const id=crypto.randomUUID();if(s.projects.some(p=>p.id===id))throw new Error('Identifiant déjà utilisé.');
 return this.write({...s,projects:[...s.projects,{id,name,docs:{}}],active:id});
 }
 select(id:string|null):ProjectState {const s=this.read();if(id!==null&&!s.projects.some(p=>p.id===id&&p['archived']!==true))throw new Error('Projet introuvable.');return this.write({...s,active:id});}
 saveDocument(projectId:string,module:'Besoins'|'Modélisation'|'Recette'|'Référentiel',value:string):ProjectState {
 const s=this.read();if(s.active!==projectId)throw new Error('Le projet actif a changé.');
 if(!s.projects.some(p=>p.id===projectId&&p['archived']!==true))throw new Error('Projet introuvable.');
 if(!['Besoins','Modélisation','Recette','Référentiel'].includes(module)||typeof value!=='string')throw new Error('Document invalide.');
 return this.write({...s,projects:s.projects.map(p=>p.id===projectId?{...p,docs:{...p.docs,[module]:value}}:p)});
 }
 updateMetadata(id:string,input:unknown):ProjectState {
 const metadata=validateMetadata(input);
 const s=this.read();
 const project=s.projects.find(p=>p.id===id);
 if(!project)throw new Error('Projet introuvable.');
 if(project['archived']===true)throw new Error('Projet archivé : modification interdite.');
 const previous=project['projectMetadata'];
 if(previous!==undefined&&(!previous||typeof previous!=='object'||Array.isArray(previous)))throw new Error('Métadonnées historiques invalides.');
 return this.write({...s,projects:s.projects.map(p=>p.id===id?{...p,projectMetadata:{...(previous as Record<string,unknown>|undefined),...metadata}}:p)});
 }
 setArchived(id:string,archived:boolean):ProjectState {
 if(typeof archived!=='boolean')throw new Error('Statut d’archivage invalide.');
 const s=this.read();const p=s.projects.find(p=>p.id===id);
 if(!p)throw new Error('Projet introuvable.');
 if(p['archived']===archived)return s;
 return this.write({...s,active:archived&&s.active===id?null:s.active,projects:s.projects.map(p=>p.id===id?{...p,archived}:p)});
 }
 private write(s:ProjectState):ProjectState {this.storage.setItem(KEY,JSON.stringify(s));return s;}
}
