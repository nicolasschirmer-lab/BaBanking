import {isLoginResponse,isLogoutResponse} from '../contracts/maestro-api-validation.js';
export function createBrowserSession({fetchImpl=globalThis.fetch,now=Date.now}={}){
 let session=null,revision=0;
 function current(){if(session&&session.expiresAt<=now())session=null;return session;}
 async function login(assertion){
  const attempt=++revision;session=null;
  const response=await fetchImpl('/api/maestro/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({assertion}),cache:'no-store',redirect:'error',credentials:'same-origin'});
  if(!response.ok)throw Error(response.status===401?'UNAUTHENTICATED':'LOGIN_UNAVAILABLE');
  const data=await response.json();
  if(!isLoginResponse(data)||data.expiresAt<=now())throw Error('INVALID_SESSION');
  if(attempt!==revision)throw Error('SESSION_SUPERSEDED');
  session=Object.freeze({token:data.token,expiresAt:data.expiresAt});return {expiresAt:session.expiresAt};
 }
 async function logout(){
  ++revision;const previous=current();session=null;
  if(!previous)return;
  const response=await fetchImpl('/api/maestro/logout',{method:'POST',headers:{authorization:'Bearer '+previous.token},cache:'no-store',redirect:'error',credentials:'same-origin'});
  if(!response.ok)throw Error('LOGOUT_UNCONFIRMED');
  try{if(!isLogoutResponse(await response.json()))throw Error('INVALID_ACK');}catch{throw Error('LOGOUT_UNCONFIRMED');}
 }
 return Object.freeze({login,logout,credential:()=>current()?.token??null,isAuthenticated:()=>!!current()});
}
