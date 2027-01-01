import {Component,input,output,signal,computed} from '@angular/core';
import type {Project} from './project-store';
import {PROJECT_PHASES} from './project-metadata';
const labels:Record<string,string>={initialisation:'Initialisation',cadrage:'Cadrage',conception:'Conception',developpement:'Développement',recette:'Recette',qualification:'Qualification',production:'Production',maintenance:'Maintenance',archive:'Archivé'};
@Component({selector:'baba-project-list',standalone:true,template:`
<section aria-label="Liste des projets">
<div class="filters"><label>Rechercher un projet<input type="search" [value]="query()" (input)="query.set($any($event.target).value)" /></label>
<label>Phase<select [value]="phase()" (change)="phase.set($any($event.target).value)"><option value="">Toutes</option><option value="unknown">Non renseignée</option>@for(p of phases;track p){<option [value]="p">{{label(p)}}</option>}</select></label></div>
<p role="status">{{filtered().length}} projet(s)</p>
<div class="cards">@for(p of filtered();track p.id){<article><h3>{{p.name}}</h3><p>{{description(p) || 'Aucune description'}}</p><p>{{label(projectPhase(p))}}</p><button type="button" [attr.aria-pressed]="active()===p.id" (click)="selectProject.emit(p.id)">{{active()===p.id?'Projet actif':'Sélectionner'}}</button></article>}@empty{<p>Aucun projet correspondant.</p>}</div>
</section>`,styles:[`.filters,.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:16px}.filters label{display:grid;gap:6px;min-width:0}input,select,button{min-height:44px;max-width:100%;font:inherit}article{border:1px solid currentColor;border-radius:12px;padding:16px;min-width:0;overflow-wrap:anywhere}article h3{margin-top:0}article button{width:100%}button:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid currentColor;outline-offset:3px}`]})
export class ProjectList {
 readonly projects=input<readonly Project[]>([]);readonly active=input<string|null>(null);readonly selectProject=output<string>();readonly query=signal('');readonly phase=signal('');readonly phases=PROJECT_PHASES;
 private metadata(p:Project):Record<string,unknown>{const m=p['projectMetadata'];return m&&typeof m==='object'&&!Array.isArray(m)?m as Record<string,unknown>:{};}
 projectPhase(p:Project):string{const v=this.metadata(p)['phase'];return typeof v==='string'&&Object.hasOwn(labels,v)?v:'unknown';}
 description(p:Project):string{const v=this.metadata(p)['description'];return typeof v==='string'?v:'';}
 label(p:string):string{return Object.hasOwn(labels,p)?labels[p]:'Non renseignée';}
 readonly filtered=computed(()=>{const q=this.query().trim().toLocaleLowerCase('fr');return this.projects().filter(p=>(!this.phase()||this.projectPhase(p)===this.phase())&&(!q||[p.name,this.description(p)].some(v=>v.toLocaleLowerCase('fr').includes(q))));});
}
