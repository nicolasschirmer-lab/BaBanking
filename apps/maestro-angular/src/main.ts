import {AnomaliesComponent} from './anomalies.component';
import {TasksComponent} from './tasks.component';
import {SessionService} from './session.service';
import {CookieAuthCoordinatorService} from './cookie-auth-coordinator.service';
import {RecoveryComponent} from './recovery.component';
import {MAESTRO_AUTH_MODE,deriveUiScope} from './ui-session';
import {Component,computed,inject,provideZonelessChangeDetection} from '@angular/core';
import {bootstrapApplication} from '@angular/platform-browser';
@Component({selector:'maestro-root',standalone:true,imports:[RecoveryComponent,TasksComponent,AnomaliesComponent],template:`
<main>
<h1>Maestro Control Center</h1>
<p>Socle Angular — fournisseur d’identité non raccordé.</p>
<p role="status">{{sessionLabel()}}</p>
@if(mode==='cookie'&&(cookies.state()==='active'||cookies.state()==='unconfirmed')){
<button type="button" (click)="logout()">Se déconnecter</button>
}
<maestro-recovery [tenantId]="activeScope()?.tenantId ?? ''" [projectId]="activeScope()?.projectId ?? ''" [credential]="activeScope()?.credential ?? null"></maestro-recovery>
<maestro-tasks [tenantId]="activeScope()?.tenantId ?? ''" [projectId]="activeScope()?.projectId ?? ''" [credential]="activeScope()?.credential ?? null"></maestro-tasks>
<maestro-anomalies [tenantId]="activeScope()?.tenantId ?? ''" [projectId]="activeScope()?.projectId ?? ''" [credential]="activeScope()?.credential ?? null"></maestro-anomalies>
</main>`})
class MaestroRoot {
 readonly mode=inject(MAESTRO_AUTH_MODE);
 readonly sessions=inject(SessionService);
 readonly cookies=inject(CookieAuthCoordinatorService);
 readonly activeScope=computed(()=>this.mode==='cookie'?deriveUiScope('cookie',null,this.cookies.session()):deriveUiScope('bearer',this.sessions.session(),null));
 readonly sessionLabel=computed(()=>{
  if(this.activeScope())return 'Session active';
  if(this.mode==='cookie')return ({disconnected:'Non connecté',connecting:'Connexion en cours…',active:'Non connecté',disconnecting:'Déconnexion en cours…',unconfirmed:'Déconnexion non confirmée. Réessayez.'})[this.cookies.state()];
  return 'Non connecté';
 });
 async logout(){try{await this.cookies.logout();}catch{/* The coordinator exposes the unconfirmed state. */}}
}
bootstrapApplication(MaestroRoot,{providers:[provideZonelessChangeDetection()]}).catch(console.error);
