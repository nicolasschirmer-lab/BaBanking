import {Component,input,signal,computed,effect,inject,OnDestroy} from '@angular/core';
import {MaestroApiService} from './maestro-api.service';
import {DashboardResponse} from './dashboard-contract';
@Component({selector:'maestro-tasks',standalone:true,template:`
<section aria-labelledby="tasks-heading">
<h2 id="tasks-heading">Tâches Maestro</h2>
<button type="button" (click)="load()" [disabled]="busy() || !credential() || !projectId() || !tenantId()">Actualiser les tâches</button>
<p role="status">{{message()}}</p>
@if(data(); as d){
<p>{{d.totalTasks}} tâches · GO : {{d.counts.GO}} · NO-GO : {{d.counts.NO_GO}} · Non déterminé : {{d.counts.UNDETERMINED}}</p>
<label>Qualification <select (change)="filter.set($any($event.target).value)"><option value="">Toutes</option><option value="GO">GO</option><option value="NO_GO">NO-GO</option><option value="UNDETERMINED">Non déterminée</option></select></label>
<ul>
@for(task of visible(); track task.runId + ':' + task.key){
<li><strong>{{task.key}}</strong> — {{task.agent}} — {{task.state}} — {{task.quality}}
<p>Exécution : {{task.runId}}</p>
@if(task.receipt){<p>Preuve : {{task.receipt}} · Commit : {{task.expectedCommit}}</p>}
</li>
} @empty {<li>Aucune tâche correspondant au filtre.</li>}
</ul>
}
</section>`})
export class TasksComponent implements OnDestroy {
 readonly tenantId=input('');readonly projectId=input('');readonly credential=input('');
 readonly data=signal<DashboardResponse|null>(null);readonly busy=signal(false);
 readonly message=signal('Sélectionnez un projet et connectez-vous.');
 readonly filter=signal('');
 readonly visible=computed(()=>this.data()?.tasks.filter(t=>!this.filter()||t.quality===this.filter())??[]);
 private readonly api=inject(MaestroApiService);private pending?:AbortController;
 constructor(){effect(()=>{this.tenantId();this.projectId();this.credential();this.clear();});}
 private clear(){this.pending?.abort();this.pending=undefined;this.data.set(null);this.busy.set(false);this.filter.set('');this.message.set('Actualisez les tâches pour consulter le projet.');}
 ngOnDestroy(){this.clear();}
 async load(){
  this.clear();
  const scope={tenantId:this.tenantId(),projectId:this.projectId()},credential=this.credential();
  if(!scope.tenantId||!scope.projectId||!credential){this.message.set('Connexion et projet requis.');return;}
  const controller=new AbortController();this.pending=controller;this.busy.set(true);this.message.set('Chargement des tâches…');
  try{const data=await this.api.dashboard(scope,credential,controller.signal);
   if(this.pending!==controller||controller.signal.aborted||scope.tenantId!==this.tenantId()||scope.projectId!==this.projectId()||credential!==this.credential())return;
   this.data.set(data);this.message.set('Tâches actualisées.');
  }catch(e){if(this.pending===controller&&!controller.signal.aborted)this.message.set(e instanceof Error&&e.message==='FORBIDDEN'?'Accès refusé. Vérifiez vos droits.':'Les tâches sont momentanément indisponibles.');}
  finally{if(this.pending===controller){this.pending=undefined;this.busy.set(false);}}
 }
}
