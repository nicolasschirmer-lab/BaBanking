import {Injectable,inject} from '@angular/core';
import {AuthApiService} from './auth-api.service.js';
import {SessionService} from './session.service.js';
export type ResolveAuthorizedScope=(token:string,signal:AbortSignal)=>Promise<{tenantId:string;projectId:string}>;
@Injectable({providedIn:'root'})
export class AuthCoordinatorService {
 private readonly api=inject(AuthApiService);
 private readonly sessions=inject(SessionService);
 private pending?:AbortController;
 private generation=0;
 async login(assertion:string,resolveScope:ResolveAuthorizedScope):Promise<void>{
  const generation=++this.generation;
  await this.clearSession();
  if(generation!==this.generation)throw Error('ABORTED');
  const controller=new AbortController();
  this.pending?.abort();this.pending=controller;
  let token:string|undefined;
  try{
   const issued=await this.api.login(assertion,controller.signal);token=issued.token;
   const scope=await resolveScope(token,controller.signal);
   controller.signal.throwIfAborted();
   if(this.pending!==controller||generation!==this.generation)throw Error('ABORTED');
   this.sessions.acceptAuthenticatedSession({...scope,credential:token,expiresAt:issued.expiresAt});
  }catch(error){
   if(token)await this.api.logout(token).catch(()=>{});
   throw error;
  }finally{if(this.pending===controller)this.pending=undefined;}
 }
 async logout():Promise<void>{
  ++this.generation;
  await this.clearSession();
 }
 private async clearSession():Promise<void>{
  this.pending?.abort();this.pending=undefined;
  const token=this.sessions.session()?.credential;
  this.sessions.clear();
  if(token)await this.api.logout(token);
 }
}
