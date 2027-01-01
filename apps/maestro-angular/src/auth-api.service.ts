import {Injectable} from '@angular/core';
import {maestroJsonRequest} from './maestro-json-http.js';
export interface IssuedSession {token:string;expiresAt:number}
@Injectable({providedIn:'root'})
export class AuthApiService {
 async login(assertion:string,signal?:AbortSignal):Promise<IssuedSession>{
  if(!assertion.trim()||assertion.length>16384)throw Error('INVALID_ASSERTION');
  const data=await maestroJsonRequest('login','anonymous',{assertion,signal,errorForStatus:status=>status===401?'UNAUTHENTICATED':'UNAVAILABLE'}) as IssuedSession;
  signal?.throwIfAborted();
  if(!data||typeof data.token!=='string'||!/^[a-f0-9]{64}$/.test(data.token)||!Number.isSafeInteger(data.expiresAt)||data.expiresAt<=Date.now())throw Error('INVALID_SESSION');
  return data;
 }
 async logout(token:string):Promise<void>{
  if(!/^[a-f0-9]{64}$/.test(token))throw Error('INVALID_SESSION');
  const data=await maestroJsonRequest('logout',{bearer:token},{errorForStatus:()=> 'LOGOUT_UNCONFIRMED'}) as {ok?:boolean}|null;
  if(data?.ok!==true)throw Error('LOGOUT_UNCONFIRMED');
 }
}
