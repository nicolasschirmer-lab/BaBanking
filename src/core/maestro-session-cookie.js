const name='__Host-maestro';
const valid=token=>typeof token==='string'&&/^[a-f0-9]{64}$/.test(token);
export function sessionCookie(token,ttlSeconds){
 if(!valid(token)||!Number.isSafeInteger(ttlSeconds)||ttlSeconds<1||ttlSeconds>3600)throw Error('INVALID_SESSION_COOKIE');
 return name+'='+token+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+ttlSeconds;
}
export function clearSessionCookie(){return name+'=; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=0';}
export function readSessionCookie(header){
 if(typeof header!=='string'||header.length>8192)return null;
 const matches=header.split(';').map(s=>s.trim()).filter(s=>s.startsWith(name+'='));
 if(matches.length!==1)return null;
 const token=matches[0].slice(name.length+1);
 return valid(token)?token:null;
}
export function allowSessionMutation({origin,expectedOrigin,method}={}){
 if(typeof expectedOrigin!=='string'||typeof origin!=='string'||!['POST','PUT','PATCH','DELETE'].includes(method))return false;
 try{const u=new URL(expectedOrigin);return u.protocol==='https:'&&u.origin===expectedOrigin&&origin===expectedOrigin;}catch{return false;}
}
