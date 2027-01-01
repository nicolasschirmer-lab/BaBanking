import {Injectable,signal} from '@angular/core';
import {cookieSessionRequest} from './cookie-session-transport.js';
import {resolveCookieProjectContext} from './cookie-project-context.js';
export interface CookieProjectSession {tenantId:string;projectId:string;expiresAt:number}
export type CookieSessionState='disconnected'|'connecting'|'active'|'disconnecting'|'unconfirmed';
@Injectable({providedIn:'root'})
export class CookieAuthCoordinatorService {
 private readonly current=signal<Readonly<CookieProjectSession>|null>(null);
 private readonly phase=signal<CookieSessionState>('disconnected');
 readonly session=this.current.asReadonly();
 readonly state=this.phase.asReadonly();
 private tail:Promise<void>=Promise.resolve();
 private generation=0;
 private reads?:AbortController;
 private timer?:ReturnType<typeof setTimeout>;
 // Session-changing requests must be serialized: aborting a fetch does not prove Set-Cookie was not applied.
 private enqueue<T>(operation:()=>Promise<T>):Promise<T>{
  const next=this.tail.then(operation);
  this.tail=next.then(()=>undefined,()=>undefined);
  return next;
 }
 private clearLocal(){
  this.reads?.abort();this.reads=undefined;
  if(this.timer!==undefined){clearTimeout(this.timer);this.timer=undefined;}
  this.current.set(null);
 }
 private check(generation:number){if(generation!==this.generation)throw Error('SUPERSEDED');}
 async login(assertion:string,projectId:string):Promise<void>{
  if(typeof assertion!=='string'||!assertion.trim()||assertion.length>16384||typeof projectId!=='string'||!projectId.trim()||projectId.length>256)throw Error('INVALID_REQUEST');
  const generation=++this.generation;
  this.clearLocal();this.phase.set('connecting');
  return this.enqueue(async()=>{
   this.check(generation);
   try{
    const issued=await cookieSessionRequest('login',assertion);
    this.check(generation);
    if(!('expiresAt' in issued))throw Error('INVALID_RESPONSE');
    const controller=new AbortController();this.reads=controller;
    const context=await resolveCookieProjectContext(projectId,controller.signal);
    this.check(generation);
    controller.signal.throwIfAborted();this.reads=undefined;
    const remaining=issued.expiresAt-Date.now();if(remaining<=0)throw Error('SESSION_EXPIRED');
    this.current.set(Object.freeze({...context,expiresAt:issued.expiresAt}));this.phase.set('active');
    this.timer=setTimeout(()=>{if(generation===this.generation){this.clearLocal();this.phase.set('disconnected');}},remaining);
   }catch(error){
    if(generation===this.generation){
     this.clearLocal();
     // A failed login/context read may still have set a cookie. Attempt explicit cleanup.
     let confirmed=false;
     try{await cookieSessionRequest('logout');confirmed=true;}catch{/* Server state is not confirmed. */}
     if(generation===this.generation)this.phase.set(confirmed?'disconnected':'unconfirmed');
    }
    throw error;
   }
  });
 }
 async logout():Promise<void>{
  const generation=++this.generation;
  this.clearLocal();this.phase.set('disconnecting');
  return this.enqueue(async()=>{
   // Even if superseded, complete the requested logout before the next login.
   try{await cookieSessionRequest('logout');if(generation===this.generation)this.phase.set('disconnected');}
   catch(error){if(generation===this.generation)this.phase.set('unconfirmed');throw error;}
  });
 }
}
