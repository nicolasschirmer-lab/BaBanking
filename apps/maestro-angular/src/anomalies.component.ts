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
 readonly tenantId=input('');readonly projectId=input('');readonly credential=input('');
 readonly data=signal<AnomalyResponse|null>(null);readonly busy=signal(false);readonly message=signal('Connexion et projet requis.');
 readonly filter=signal('');readonly labels=labels;readonly statuses=Object.keys(labels) as AnomalyStatus[];
 readonly visible=computed(()=>this.data()?.entries.filter(a=>!this.filter()||a.status===this.filter())??[]);
 private readonly api=inject(MaestroApiService);private pending?:AbortController;
 constructor(){effect(()=>{this.tenantId();this.projectId();this.credential();this.clear();});}
 private clear(){this.pending?.abort();this.pending=undefined;this.data.set(null);this.busy.set(false);this.filter.set('');this.message.set('Actualisez le registre pour consulter le projet.');}
 ngOnDestroy(){this.clear();}
 async load(){
  this.clear();const scope={tenantId:this.tenantId(),projectId:this.projectId()},credential=this.credential();
  if(!scope.tenantId||!scope.projectId||!credential){this.message.set('Connexion et projet requis.');return;}
  const controller=new AbortController();this.pending=controller;this.busy.set(true);this.message.set('Chargement des anomalies…');
  try{const data=await this.api.anomalies(scope,credential,controller.signal);
   if(this.pending!==controller||controller.signal.aborted||scope.tenantId!==this.tenantId()||scope.projectId!==this.projectId()||credential!==this.credential())return;
   this.data.set(data);this.message.set('Registre actualisé.');
  }catch(e){if(this.pending===controller&&!controller.signal.aborted)this.message.set(e instanceof Error&&e.message==='FORBIDDEN'?'Accès refusé. Vérifiez vos droits.':'Registre momentanément indisponible.');}
  finally{if(this.pending===controller){this.pending=undefined;this.busy.set(false);}}
 }
}
