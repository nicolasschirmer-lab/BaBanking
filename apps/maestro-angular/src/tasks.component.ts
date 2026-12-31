import type {MaestroReadCredential} from './maestro-transport';
import {ScopedReadState} from './scoped-read-state';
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
 readonly tenantId=input('');readonly projectId=input('');readonly credential=input<MaestroReadCredential|null>(null);
 private readonly readState=new ScopedReadState<DashboardResponse>(()=>({tenantId:this.tenantId(),projectId:this.projectId(),credential:this.credential()}),'tasks');
 readonly data=this.readState.data;readonly busy=this.readState.busy;readonly message=this.readState.message;
 readonly filter=signal('');
 readonly visible=computed(()=>this.data()?.tasks.filter(t=>!this.filter()||t.quality===this.filter())??[]);
 private readonly api=inject(MaestroApiService);
 constructor(){effect(()=>this.clear());}
 private clear(){this.readState.reset();this.filter.set('');}
 ngOnDestroy(){this.clear();}
 async load(){
  this.filter.set('');
  await this.readState.read((scope,signal)=>this.api.dashboard(scope,scope.credential,signal));
 }
}
