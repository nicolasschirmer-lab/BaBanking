import {randomUUID} from 'node:crypto';
import {openFallbackRetryStore} from './maestro-fallback-retry-store.js';
import {createFallbackScheduler} from './maestro-fallback-scheduler.js';
// Preserve registry order; eligibility must not reorder the persisted scan.
function eligibleEntries(entries,store){
 if(!Array.isArray(entries))throw Error('INVALID_SCOPES');
 return entries.flatMap(entry=>{
  const state=store.read(entry.scope);
  if(state?.suspended)return [];
  return [{...entry,retryAt:Math.max(entry.retryAt??0,state?.retryAt??0)}];
 });
}
export function openFallbackScheduledRuntime({filename,listScopes,authorize,execute,maxScopes=20}){
 if(![listScopes,authorize,execute].every(f=>typeof f==='function'))throw Error('INVALID_CONFIGURATION');
 const store=openFallbackRetryStore(filename);
 try{
 const cycle=createFallbackScheduler({maxScopes,authorize,execute,readCursor:()=>store.readCursor(),writeCursor:position=>store.writeCursor(position),
 listScopes:async()=>eligibleEntries(await listScopes(),store),
 journal:event=>store.record({...event,eventId:randomUUID()})});
 let busy=false,closed=false;
 return Object.freeze({async cycle(args){if(closed)throw Error('RUNTIME_CLOSED');if(busy)return {status:'busy'};busy=true;const owner=randomUUID();try{if(!store.claimCycle(owner))return {status:'busy'};const result=await cycle(args);if(!store.releaseCycle(owner))throw Error('CYCLE_CLAIM_LOST');return result;}finally{busy=false;}},close(){if(busy)throw Error('RUNTIME_BUSY');if(!closed){store.close();closed=true;}}});
 }catch(e){store.close();throw e;}
}
