import type {MaestroReadCredential} from './maestro-transport';
import {ScopedReadState} from './scoped-read-state';
import {Component,input,signal,computed,effect,inject,OnDestroy} from '@angular/core';
import {MaestroApiService} from './maestro-api.service';
import {AnomalyResponse,AnomalyStatus} from './anomaly-contract';
const labels:Record<AnomalyStatus,string>={open:'Ouverte',diagnosing:'Diagnostic',retesting:'Nouvelle recette',qualifying:'Qualification',qualified:'Qualifiée',closed:'Clôturée'};
@Component({selector:'maestro-anomalies',standalone:true,template:`
<section aria-labelledby="anomalies-heading">
<h2 id="anomalies-heading">Registre des anomalies</h2>
<button type="button" (click)="load()" [disabled]="busy() || !credential() || !projectId() || !tenantId()">Actualiser les anomalies</button>
<p role="status">{{message()}}</p>
@if(data(); as d){
<p>{{d.entries.length}} anomalies</p>
<label>État <select #status [value]="filter()" (change)="filter.set(status.value)"><option value="">Tous</option>@for(s of statuses;track s){<option [value]="s">{{labels[s]}}</option>}</select></label>
<ul>@for(a of visible();track a.id){
<li><strong>{{a.code}}</strong> — {{labels[a.status]}}<p>Responsable : {{a.assignee ?? 'Aucun'}} · Occurrences : {{a.occurrences}}</p>
<details><summary>Historique de {{a.code}}</summary>
<ul>@for(h of a.history;track $index){<li>{{h.at}} — {{h.runId}} — {{h.key}}</li>}</ul>
<ul>@for(h of a.lifecycle ?? [];track $index){<li>{{h.at}} — {{h.actor}} — {{labels[h.from]}} → {{labels[h.to]}} @if(h.evidence){· {{h.evidence}}}</li>}</ul>
</details></li>
}@empty{<li>Aucune anomalie correspondant au filtre.</li>}</ul>
}
</section>`})
export class AnomaliesComponent implements OnDestroy{
 readonly tenantId=input('');readonly projectId=input('');readonly credential=input<MaestroReadCredential|null>(null);
 private readonly readState=new ScopedReadState<AnomalyResponse>(()=>({tenantId:this.tenantId(),projectId:this.projectId(),credential:this.credential()}),'anomalies');
 readonly data=this.readState.data;readonly busy=this.readState.busy;readonly message=this.readState.message;
 readonly filter=signal('');readonly labels=labels;readonly statuses=Object.keys(labels) as AnomalyStatus[];
 readonly visible=computed(()=>this.data()?.entries.filter(a=>!this.filter()||a.status===this.filter())??[]);
 private readonly api=inject(MaestroApiService);
 constructor(){effect(()=>this.clear());}
 private clear(){this.readState.reset();this.filter.set('');}
 ngOnDestroy(){this.clear();}
 async load(){
  this.filter.set('');
  await this.readState.read((scope,signal)=>this.api.anomalies(scope,scope.credential,signal));
 }
}
