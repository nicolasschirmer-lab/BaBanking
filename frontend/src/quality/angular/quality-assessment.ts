import {Component} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {evaluate,type Answer,type State,type Reference} from '../evaluate';
@Component({standalone:true,selector:'qua-assessment',imports:[FormsModule],template:`
<h2>Évaluation DoR / DoD</h2><p>Simulation fictive locale — aucune sauvegarde ni qualification.</p>
<label>Référentiel <select [ngModel]="kind" (ngModelChange)="change($event)"><option value="DoR">DoR</option><option value="DoD">DoD</option></select></label>
@for(c of reference.criteria;track c.id;let i=$index){
<fieldset><legend>{{labels[i]}} — obligatoire, protégé</legend>
<label>État <select [(ngModel)]="answers[i].state"><option value="UNKNOWN">Non évalué</option><option value="PASS">Conforme</option><option value="FAIL">Non conforme</option></select></label>
<label>Preuve fictive <input [(ngModel)]="pointers[i]" placeholder="Référence du justificatif"></label>
</fieldset>}
<p aria-live="polite">Critères : {{result.gate==='BLOCKED'?'Bloqués':'Satisfaits'}} — Qualification non exécutée</p>
@for(r of result.results;track r.criterionId){@if(r.blocking){<p>{{r.criterionId}} : {{r.reason==='MISSING_EVIDENCE'?'Preuve manquante':'Critère non satisfait'}}</p>}}
`,styles:[`fieldset{margin:1rem 0;padding:1rem}label{display:block;margin:.5rem 0}input,select{max-width:100%;font:inherit}`]})
export class QualityAssessment {
 kind='DoR';labels:string[]=[];reference!:Reference;answers:Answer[]=[];pointers:string[]=[];
 readonly context={tenantId:'synthetic-demo',version:'demo-1',artifactId:'DEMO-PBI'};
 constructor(){this.change('DoR')}
 change(kind:string){this.kind=kind;this.labels=kind==='DoD'?['Critères d’acceptation','Tests','Sécurité']:['Besoin explicite','Critères d’acceptation','Risques identifiés'];this.reference={tenantId:this.context.tenantId,version:this.context.version,criteria:this.labels.map((_,i)=>({id:kind+'-'+(i+1),mandatory:true,protected:true,allowNA:false,requiresEvidence:true}))};this.answers=this.reference.criteria.map(c=>({criterionId:c.id,state:'UNKNOWN' as State}));this.pointers=this.labels.map(()=> '')}
 get result(){return evaluate(this.reference,this.context,this.answers.map((a,i)=>({...a,evidence:this.pointers[i].trim()?[{...this.context,criterionId:a.criterionId,pointer:this.pointers[i]}]:[]})))}
}
