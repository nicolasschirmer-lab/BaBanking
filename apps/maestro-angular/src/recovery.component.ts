import type {MaestroReadCredential} from './maestro-transport';
import {connectionRequired,moduleMessages,requestError} from './user-messages';
import {ScopedRequest} from './scoped-request';
import {Component,OnDestroy,input,signal,inject,effect} from '@angular/core';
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
 readonly busy=signal(false);readonly message=signal('');
 private readonly api=inject(MaestroApiService);private readonly requests=new ScopedRequest();
 constructor(){effect(()=>{this.tenantId();this.projectId();this.credential();this.clear();});}
 clear(){this.requests.cancel();this.busy.set(false);this.message.set(this.tenantId() && this.projectId() && this.credential() ? moduleMessages.recovery.idle : connectionRequired);}
 ngOnDestroy(){this.clear();}
 async inspect(runId:string){
  this.clear();if(!runId.trim()){this.message.set('Renseignez un identifiant.');return;}
  const scope={tenantId:this.tenantId(),projectId:this.projectId(),credential:this.credential()};
  if(!scope.tenantId||!scope.projectId||!scope.credential){this.message.set(connectionRequired);return;}
  const controller=this.requests.begin();this.busy.set(true);this.message.set(moduleMessages.recovery.loading);
  try{const result=await this.api.recovery({tenantId:scope.tenantId,projectId:scope.projectId,runId:runId.trim()},scope.credential,controller.signal);
   if(this.requests.accepts(controller,scope,{tenantId:this.tenantId(),projectId:this.projectId(),credential:this.credential()}))this.message.set(this.describe(result.status));
  }catch(e){if(this.requests.accepts(controller,scope,{tenantId:this.tenantId(),projectId:this.projectId(),credential:this.credential()}))this.message.set(requestError(e,'recovery'));}
  finally{if(this.requests.finish(controller))this.busy.set(false);}
 }
 private describe(status:RecoveryStatus):string{return ({TERMINAL:'Traitement terminé.',READY_FOR_AUTHORIZED_STEP:'Traitement prêt pour une étape autorisée.',RECONCILE_WITH_AUTHORIZATION:'Preuve disponible : réconciliation sous autorisation.',MANUAL_UNKNOWN_OUTCOME:'Résultat non confirmé. Ne relancez pas la tâche.',MANUAL_STALE_CLAIM:'Dossier modifié : vérification nécessaire.',MANUAL_RECEIPT_MISMATCH:'Preuve incohérente. Ne relancez pas la tâche.',INVALID:'Diagnostic indisponible.'})[status];}
}
