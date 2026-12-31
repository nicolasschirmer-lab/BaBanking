import {Injectable,signal} from '@angular/core';
export interface MaestroSession {tenantId:string;projectId:string;credential:string;expiresAt:number}
@Injectable({providedIn:'root'})
export class SessionService {
 private readonly current=signal<Readonly<MaestroSession>|null>(null);
 readonly session=this.current.asReadonly();
 private expiryTimer?:ReturnType<typeof setTimeout>;
 private controller=new AbortController();
 get signal():AbortSignal{return this.controller.signal;}
 // Only a trusted authentication adapter may supply a server-issued session.
 acceptAuthenticatedSession(value:MaestroSession){
  if(!value.tenantId||!value.projectId||!value.credential||!Number.isSafeInteger(value.expiresAt)||value.expiresAt<=Date.now()||value.expiresAt-Date.now()>3600000)throw Error('INVALID_SESSION');
  this.clear();
  this.current.set(Object.freeze({...value}));
  this.expiryTimer=setTimeout(()=>this.clear(),Math.max(0,value.expiresAt-Date.now()));
 }
 clear(){if(this.expiryTimer!==undefined){clearTimeout(this.expiryTimer);this.expiryTimer=undefined;}this.controller.abort();this.controller=new AbortController();this.current.set(null);}
}
