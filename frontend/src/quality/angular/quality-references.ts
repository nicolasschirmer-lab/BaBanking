import {Component} from '@angular/core';
import {FormsModule} from '@angular/forms';
import dor from '../templates/dor.json';
import dod from '../templates/dod.json';
@Component({standalone:true,selector:'qua-references',imports:[FormsModule],template:`
<h2>Référentiels qualité</h2><p>Brouillon local de démonstration. Aucune publication ni sauvegarde.</p>
<label>Modèle <select [ngModel]="kind" (ngModelChange)="select($event)"><option value="DoR">DoR</option><option value="DoD">DoD</option></select></label>
<p>Version source : {{version}}</p>
@for(c of criteria;track c.id){<fieldset><legend>{{c.id}} — {{c.label}}</legend>
@if(c.protected){<p>Critère protégé par l’éditeur : modification interdite.</p>}
<label><input type="checkbox" [(ngModel)]="c.mandatory" [disabled]="c.protected"> Obligatoire</label>
<label><input type="checkbox" [(ngModel)]="c.requiresEvidence" [disabled]="c.protected"> Preuve requise</label>
<label><input type="checkbox" [(ngModel)]="c.allowNA" [disabled]="c.protected"> Non applicable autorisé</label>
</fieldset>}
<button type="button" (click)="select(kind)">Réinitialiser le brouillon</button>
`,styles:[`fieldset{margin:1rem 0;padding:1rem}label{display:block;margin:.5rem 0}`]})
export class QualityReferences {
 kind='DoR';version='';criteria:typeof dor.criteria=[];
 constructor(){this.select('DoR')}
 select(kind:string){this.kind=kind==='DoD'?'DoD':'DoR';const source=this.kind==='DoD'?dod:dor;this.version=source.version;this.criteria=structuredClone(source.criteria)}
}
