import {Injectable} from '@angular/core';
export interface IssuedSession {token:string;expiresAt:number}
@Injectable({providedIn:'root'})
export class AuthApiService {
 async login(assertion:string,signal?:AbortSignal):Promise<IssuedSession>{
  if(!assertion.trim()||assertion.length>16384)throw Error('INVALID_ASSERTION');
  signal?.throwIfAborted();
  const response=await fetch('/api/maestro/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({assertion}),cache:'no-store',redirect:'error',signal});
  if(!response.ok)throw Error(response.status===401?'UNAUTHENTICATED':'UNAVAILABLE');
  const data=await response.json() as IssuedSession;
  signal?.throwIfAborted();
  if(!data||typeof data.token!=='string'||!/^[a-f0-9]{64}$/.test(data.token)||!Number.isSafeInteger(data.expiresAt)||data.expiresAt<=Date.now())throw Error('INVALID_SESSION');
  return data;
 }
 async logout(token:string):Promise<void>{
  if(!/^[a-f0-9]{64}$/.test(token))throw Error('INVALID_SESSION');
  const response=await fetch('/api/maestro/logout',{method:'POST',headers:{Authorization:'Bearer '+token},cache:'no-store',redirect:'error'});
  if(!response.ok)throw Error('LOGOUT_UNCONFIRMED');
  const data=await response.json();
  if(data?.ok!==true)throw Error('LOGOUT_UNCONFIRMED');
 }
}
