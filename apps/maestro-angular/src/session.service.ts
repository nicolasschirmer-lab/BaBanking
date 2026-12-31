import {Injectable,signal} from '@angular/core';
export interface MaestroSession {tenantId:string;projectId:string;credential:string}
@Injectable({providedIn:'root'})
export class SessionService {
 private readonly current=signal<Readonly<MaestroSession>|null>(null);
 readonly session=this.current.asReadonly();
 private controller=new AbortController();
 get signal():AbortSignal{return this.controller.signal;}
 // Only a trusted authentication adapter may supply a server-issued session.
 acceptAuthenticatedSession(value:MaestroSession){
  if(!value.tenantId||!value.projectId||!value.credential)throw Error('INVALID_SESSION');
  this.clear();
  this.current.set(Object.freeze({...value}));
 }
 clear(){this.controller.abort();this.controller=new AbortController();this.current.set(null);}
}
