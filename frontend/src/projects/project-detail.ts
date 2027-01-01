import {Component,input,output,signal,OnChanges} from '@angular/core';
import type {Project} from './project-store';
import {emptyMetadata,validateMetadata,PROJECT_PHASES,ProjectMetadata} from './project-metadata';
@Component({selector:'baba-project-detail',standalone:true,template:`
<section aria-label="Fiche projet">
<h2>{{project().name}}</h2>
<form novalidate (submit)="submit($event)">
@for(f of fields;track f.key){<label>{{f.label}}<input [value]="draft()[f.key]" [attr.maxlength]="f.key==='description'?4000:200" (input)="change(f.key,$any($event.target).value)"/></label>}
<label>Phase<select [value]="draft().phase??''" (change)="change('phase',$any($event.target).value||null)"><option value="">Non renseignée</option>@for(p of phases;track p){<option [value]="p">{{p}}</option>}</select></label>
@if(error()){<p role="alert">{{error()}}</p>}
<button type="submit" [disabled]="invalidHistory() || !dirty()">Enregistrer les informations</button>
</form>
@if(dirty()){<p role="status">Modifications non enregistrées.</p>}<h3>Documents existants</h3><p>{{documentCount()}} document(s) enregistré(s)</p>
<div class="actions"><button type="button" (click)="openSpace.emit('Conception')">Atelier de conception</button><button type="button" (click)="openSpace.emit('Recette')">Recette</button></div>
</section>`,styles:[`form,.actions{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:16px}label{display:grid;gap:6px;min-width:0}input,select,button{min-height:44px;max-width:100%;font:inherit}h2{overflow-wrap:anywhere}button:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid currentColor;outline-offset:3px}`]})
export class ProjectDetail implements OnChanges {
 readonly project=input.required<Project>();readonly saveMetadata=output<{id:string;metadata:ProjectMetadata}>();readonly openSpace=output<'Conception'|'Recette'>();
 readonly phases=PROJECT_PHASES;readonly fields=[{key:'description',label:'Description'},{key:'client',label:'Client'},{key:'sponsor',label:'Sponsor'},{key:'owner',label:'Responsable'}] as const;
 readonly draft=signal<ProjectMetadata>(emptyMetadata());readonly baseline=signal<ProjectMetadata>(emptyMetadata());readonly error=signal('');readonly invalidHistory=signal(false);dirty(){return JSON.stringify(this.draft())!==JSON.stringify(this.baseline());}
 ngOnChanges(){try{const m=this.project()['projectMetadata'];this.draft.set(m===undefined?emptyMetadata():validateMetadata(m));this.baseline.set({...this.draft()});this.invalidHistory.set(false);this.error.set('');}catch{this.invalidHistory.set(true);this.error.set('Métadonnées historiques invalides. Modification bloquée.');}}
 change(key:keyof ProjectMetadata,value:string|null){if(this.invalidHistory())return;this.draft.update(d=>({...d,[key]:value}));this.error.set('');}
 documentCount(){return Object.values(this.project().docs).filter(v=>typeof v==='string'&&v.trim().length>0).length;}
 submit(e:Event){e.preventDefault();if(this.invalidHistory())return;try{this.saveMetadata.emit({id:this.project().id,metadata:validateMetadata(this.draft())});}catch{this.error.set('Informations invalides.');}}
}
