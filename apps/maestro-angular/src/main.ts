import {AnomaliesComponent} from './anomalies.component';
import {TasksComponent} from './tasks.component';
import {SessionService} from './session.service';
import {RecoveryComponent} from './recovery.component';
import {Component,inject,provideZonelessChangeDetection} from '@angular/core';
import {bootstrapApplication} from '@angular/platform-browser';
@Component({selector:'maestro-root',standalone:true,imports:[RecoveryComponent,TasksComponent,AnomaliesComponent],template:'<main><h1>Maestro Control Center</h1><p>Socle Angular — prototype non connecté.</p><p>{{sessions.session() ? "Session active" : "Non connecté"}}</p><maestro-recovery [tenantId]="sessions.session()?.tenantId ?? &quot;&quot;" [projectId]="sessions.session()?.projectId ?? &quot;&quot;" [credential]="sessions.session()?.credential ?? &quot;&quot;"></maestro-recovery><maestro-tasks [tenantId]="sessions.session()?.tenantId ?? &quot;&quot;" [projectId]="sessions.session()?.projectId ?? &quot;&quot;" [credential]="sessions.session()?.credential ?? &quot;&quot;"></maestro-tasks><maestro-anomalies [tenantId]="sessions.session()?.tenantId ?? &quot;&quot;" [projectId]="sessions.session()?.projectId ?? &quot;&quot;" [credential]="sessions.session()?.credential ?? &quot;&quot;"></maestro-anomalies></main>'})
class MaestroRoot { readonly sessions=inject(SessionService); }
bootstrapApplication(MaestroRoot,{providers:[provideZonelessChangeDetection()]}).catch(console.error);
