import {randomBytes,createHash} from 'node:crypto';
const digest=token=>createHash('sha256').update(token).digest('hex');
export function createSessionRegistry({now=Date.now,ttlMs=900000,maxSessions=10000,isActive=()=>true}={}){
 if(typeof isActive!=='function'||typeof now!=='function'||!Number.isSafeInteger(ttlMs)||ttlMs<1000||ttlMs>3600000||!Number.isSafeInteger(maxSessions)||maxSessions<1||maxSessions>100000)throw Error('INVALID_SESSION_CONFIG');
 const sessions=new Map();
 const valid=token=>typeof token==='string'&&/^[a-f0-9]{64}$/.test(token);
 function clock(){const time=now();if(!Number.isSafeInteger(time)||time<0)throw Error('INVALID_CLOCK');return time;}
 function purge(time){for(const [k,s] of sessions)if(s.expiresAt<=time)sessions.delete(k);}
 return Object.freeze({
  issue(principal){
   if(!principal||!['id','tenantId'].every(k=>typeof principal[k]==='string'&&principal[k].trim()&&principal[k].length<=256))throw Error('INVALID_PRINCIPAL');
   const subject=Object.freeze({id:principal.id,tenantId:principal.tenantId});
   if(isActive(subject)!==true)throw Error('UNAUTHENTICATED');
   const time=clock();if(time>Number.MAX_SAFE_INTEGER-ttlMs)throw Error('INVALID_CLOCK');
   purge(time);if(sessions.size>=maxSessions)throw Error('SESSION_CAPACITY');
   const token=randomBytes(32).toString('hex'),expiresAt=time+ttlMs;
   sessions.set(digest(token),{principal:subject,expiresAt});
   return {token,expiresAt};
  },
  authenticate(token){
   if(!valid(token))return null;
   const key=digest(token),s=sessions.get(key);
   if(!s)return null;
   if(s.expiresAt<=clock()){sessions.delete(key);return null;}
   if(isActive(s.principal)!==true){sessions.delete(key);return null;}
   if(sessions.get(key)!==s)return null;
   if(s.expiresAt<=clock()){sessions.delete(key);return null;}
   return s.principal;
  },
  revokePrincipal({id,tenantId}){
   let count=0;for(const [key,s] of sessions)if(s.principal.id===id&&s.principal.tenantId===tenantId){sessions.delete(key);count++;}return count;
  },
  revoke(token){return valid(token)&&sessions.delete(digest(token));}
 });
}
