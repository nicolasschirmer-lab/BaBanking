import {Component,provideZonelessChangeDetection} from '@angular/core';
import {bootstrapApplication} from '@angular/platform-browser';
@Component({selector:'maestro-root',standalone:true,template:'<main><h1>Maestro Control Center</h1><p>Socle Angular — prototype non connecté.</p></main>'})
class MaestroRoot {}
bootstrapApplication(MaestroRoot,{providers:[provideZonelessChangeDetection()]}).catch(console.error);
