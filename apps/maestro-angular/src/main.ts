import {RecoveryComponent} from './recovery.component';
import {Component,provideZonelessChangeDetection} from '@angular/core';
import {bootstrapApplication} from '@angular/platform-browser';
@Component({selector:'maestro-root',standalone:true,imports:[RecoveryComponent],template:'<main><h1>Maestro Control Center</h1><p>Socle Angular — prototype non connecté.</p><maestro-recovery></maestro-recovery></main>'})
class MaestroRoot {}
bootstrapApplication(MaestroRoot,{providers:[provideZonelessChangeDetection()]}).catch(console.error);
