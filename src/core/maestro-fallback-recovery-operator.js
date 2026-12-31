import {openFallbackRetryStore} from './maestro-fallback-retry-store.js';
import {createFallbackCycleRecovery} from './maestro-fallback-cycle-recovery.js';
// Trusted local host composition. Never expose the store or accept proof from an HTTP caller.
export function openFallbackRecoveryOperator({filename,authorizeOperator,verifyEvidence,clock=Date.now}){
 if(![authorizeOperator,verifyEvidence,clock].every(f=>typeof f==='function'))throw Error('INVALID_CONFIGURATION');
 const store=openFallbackRetryStore(filename);
 try{
  const recover=createFallbackCycleRecovery({store,authorizeOperator,verifyEvidence,clock});
  let closed=false,inFlight=0;
  async function guarded(fn){
   if(closed)throw Error('OPERATOR_CLOSED');
   inFlight++;try{return await fn();}finally{inFlight--;}
  }
  async function inspectAuthorized(credential,read){
   const action='fallback:inspect-global-cycle';
   const actor=await authorizeOperator(credential,action);
   if(typeof actor!=='string'||!actor)throw Error('FORBIDDEN');
   const result=read();
   if(await authorizeOperator(credential,action)!==actor)throw Error('FORBIDDEN');
   return result;
  }
  return Object.freeze({
   inspect:({credential})=>guarded(()=>inspectAuthorized(credential,()=>store.inspectCycle())),
   receipt:({credential,owner})=>guarded(()=>inspectAuthorized(credential,()=>store.readCycleRecovery(owner))),
   recover:args=>guarded(()=>recover(args)),
   close(){if(inFlight)throw Error('OPERATOR_BUSY');if(!closed){store.close();closed=true;}}
  });
 }catch(e){store.close();throw e;}
}
