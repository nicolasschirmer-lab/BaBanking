import {Injectable,inject} from '@angular/core';
import {AuthApiService} from './auth-api.service';
import {SessionService} from './session.service';
export type ResolveAuthorizedScope=(token:string,signal:AbortSignal)=>Promise<{tenantId:string;projectId:string}>;
@Injectable({providedIn:'root'})
export class AuthCoordinatorService {
 private readonly api=inject(AuthApiService);
 private readonly sessions=inject(SessionService);
 private pending?:AbortController;
 async login(assertion:string,resolveScope:ResolveAuthorizedScope):Promise<void>{
  await this.logout();
  const controller=new AbortController();
  this.pending?.abort();this.pending=controller;
  let token:string|undefined;
  try{
   const issued=await this.api.login(assertion,controller.signal);token=issued.token;
   const scope=await resolveScope(token,controller.signal);
   controller.signal.throwIfAborted();
   if(this.pending!==controller)throw Error('ABORTED');
   this.sessions.acceptAuthenticatedSession({...scope,credential:token,expiresAt:issued.expiresAt});
  }catch(error){
   if(token)await this.api.logout(token).catch(()=>{});
   throw error;
  }finally{if(this.pending===controller)this.pending=undefined;}
 }
 async logout():Promise<void>{
  this.pending?.abort();this.pending=undefined;
  const token=this.sessions.session()?.credential;
  this.sessions.clear();
  if(token)await this.api.logout(token);
 }
}
