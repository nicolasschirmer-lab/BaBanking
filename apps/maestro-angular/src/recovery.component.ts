import type {MaestroReadCredential} from './maestro-transport';
import {ScopedReadState} from './scoped-read-state';
import {Component,OnDestroy,input,inject,effect} from '@angular/core';
import {MaestroApiService,RecoveryStatus} from './maestro-api.service';
@Component({selector:'maestro-recovery',standalone:true,template:`
<section><h2>Diagnostic de reprise</h2>
<label for="run">Identifiant du traitement</label>
<input id="run" #run (input)="clear()" />
<button type="button" [disabled]="!credential() || !tenantId() || !projectId() || busy()" (click)="inspect(run.value)">Consulter le diagnostic</button>
<p role="status" aria-live="polite">{{message()}}</p>
<p>Ce diagnostic ne constitue pas une autorisation d’exécution.</p></section>`})
export class RecoveryComponent implements OnDestroy {
 readonly tenantId=input('');readonly projectId=input('');readonly credential=input<MaestroReadCredential|null>(null);
 private readonly readState=new ScopedReadState<RecoveryStatus>(()=>({tenantId:this.tenantId(),projectId:this.projectId(),credential:this.credential()}),'recovery');
 readonly busy=this.readState.busy;readonly message=this.readState.message;
 private readonly api=inject(MaestroApiService);
 constructor(){effect(()=>this.clear());}
 clear(){this.readState.reset();}
 ngOnDestroy(){this.clear();}
 async inspect(runId:string){
  const id=runId.trim();if(!id){this.readState.validationError('Renseignez un identifiant.');return;}
  await this.readState.read(async(scope,signal)=>(await this.api.recovery({tenantId:scope.tenantId,projectId:scope.projectId,runId:id},scope.credential,signal)).status,status=>this.describe(status));
 }
 private describe(status:RecoveryStatus):string{return ({TERMINAL:'Traitement terminé.',READY_FOR_AUTHORIZED_STEP:'Traitement prêt pour une étape autorisée.',RECONCILE_WITH_AUTHORIZATION:'Preuve disponible : réconciliation sous autorisation.',MANUAL_UNKNOWN_OUTCOME:'Résultat non confirmé. Ne relancez pas la tâche.',MANUAL_STALE_CLAIM:'Dossier modifié : vérification nécessaire.',MANUAL_RECEIPT_MISMATCH:'Preuve incohérente. Ne relancez pas la tâche.',INVALID:'Diagnostic indisponible.'})[status];}
}
