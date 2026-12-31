import {openFallbackScheduledRuntime} from './maestro-fallback-scheduled-runtime.js';
import {createFallbackPeriodic} from './maestro-fallback-periodic.js';
// Trusted host supplies credentials per scope; never persist credentials in scheduler state.
export function openFallbackAutonomousHost({filename,service,listScopes,credentialForScope,onError,intervalMs=60000,maxScopes=20,clock=Date.now,schedule=setTimeout,cancel=clearTimeout}){
 if(typeof service?.resolveFallbackScope!=='function'||typeof service?.executeFallback!=='function'||![listScopes,credentialForScope,onError].every(f=>typeof f==='function'))throw Error('INVALID_CONFIGURATION');
 async function resolve(scope,action){
 const credential=await credentialForScope(scope);
 if(typeof credential!=='string'||!credential)return null;
 try{const actual=await service.resolveFallbackScope({credential,projectId:scope.projectId,runId:scope.runId,action});if(actual?.tenantId!==scope.tenantId||actual.projectId!==scope.projectId||actual.runId!==scope.runId)return null;return {credential,scope:actual};}catch(e){if(['FORBIDDEN','UNAUTHENTICATED'].includes(e?.message))return null;throw e;}
 }
 const runtime=openFallbackScheduledRuntime({filename,listScopes,maxScopes,authorize:async(scope,action)=>!!await resolve(scope,action),execute:async({scope,action})=>{const current=await resolve(scope,action);if(!current)throw Error('FORBIDDEN');return service.executeFallback({...current,action});}});
 try{const driver=createFallbackPeriodic({runtime,intervalMs,clock,onError,schedule,cancel});let closed=false;return Object.freeze({start(){if(closed)throw Error('HOST_CLOSED');return driver.start();},stop:()=>driver.stop(),status:()=>driver.status(),async close(){if(closed)return;closed=true;await driver.stop();runtime.close();}});}catch(e){runtime.close();throw e;}
}
