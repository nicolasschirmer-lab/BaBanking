import {randomBytes,createHash,timingSafeEqual} from 'node:crypto';
const random=()=>randomBytes(32).toString('base64url');
const hash=s=>createHash('sha256').update(s).digest();
export function createOidcFlowRegistry({now=Date.now,ttlMs=300000,maxPending=1000}={}){
 if(typeof now!=='function'||!Number.isSafeInteger(ttlMs)||ttlMs<1000||ttlMs>600000||!Number.isSafeInteger(maxPending)||maxPending<1||maxPending>10000)throw Error('INVALID_FLOW_CONFIG');
 const pending=new Map();
 const valid=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{43}$/.test(s);
 return Object.freeze({
  begin(browserBinding){
   if(!valid(browserBinding))throw Error('INVALID_BROWSER_BINDING');
   const time=now();for(const [key,value] of pending)if(value.expiresAt<=time)pending.delete(key);
   if(pending.size>=maxPending)throw Error('FLOW_CAPACITY');
   const state=random(),nonce=random(),verifier=random();
   pending.set(state,{binding:hash(browserBinding),nonce,verifier,expiresAt:time+ttlMs});
   return Object.freeze({state,nonce,challenge:hash(verifier).toString('base64url'),challengeMethod:'S256'});
  },
  consume(state,browserBinding){
   if(!valid(state)||!valid(browserBinding))throw Error('UNAUTHENTICATED');
   const flow=pending.get(state);
   if(!flow)throw Error('UNAUTHENTICATED');
   if(flow.expiresAt<=now()){pending.delete(state);throw Error('UNAUTHENTICATED');}
   if(!timingSafeEqual(flow.binding,hash(browserBinding)))throw Error('UNAUTHENTICATED');
   pending.delete(state);
   return Object.freeze({nonce:flow.nonce,verifier:flow.verifier});
  }
 });
}
