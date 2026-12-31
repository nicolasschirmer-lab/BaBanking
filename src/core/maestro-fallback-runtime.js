import {openFallbackStore} from './maestro-fallback-sqlite.js';
import {createFallbackCoordinator} from './maestro-fallback-coordinator.js';
import {createFallbackCircuitAdapter} from './maestro-fallback-circuit-adapter.js';
import {createFallbackReconciler} from './maestro-fallback-reconcile.js';
import {createFallbackContinuation} from './maestro-fallback-continuation.js';
// Trusted host composition; authorization and backlog resolution must be server-owned.
export function openFallbackRuntime({filename,circuit,resolveTask,authorize,loadWork,maxAttempts=5}){
 if(typeof resolveTask!=='function'||typeof authorize!=='function'||typeof loadWork!=='function')throw Error('INVALID_CONFIGURATION');
 const store=openFallbackStore(filename);
 try{
 const dispatch=createFallbackCircuitAdapter({circuit,authorize:(task,target)=>authorize(task,'circuit-dispatch',target)});
 const coordinator=createFallbackCoordinator({store,authorize,dispatch,resolveTask,maxAttempts});
 const reconcile=createFallbackReconciler({store,circuit,authorize});
 const continuation=typeof circuit.resume==='function'?createFallbackContinuation({store,circuit,authorize,reconcile}):null;
 let closed=false,busy=false;
 async function guarded(fn){if(closed)throw Error('RUNTIME_CLOSED');if(busy)throw Error('RUNTIME_BUSY');busy=true;try{return await fn();}finally{busy=false;}}
 return Object.freeze({
 step(scope){return guarded(async()=>{if(await authorize(scope,'plan')!==true)throw Error('FORBIDDEN');const work=await loadWork(scope);return coordinator.step({scope,items:work.items,blockers:work.blockers,now:work.now});});},
 reconcile(scope){return guarded(()=>reconcile(scope));},
 continuePending(scope){return guarded(()=>{if(!continuation)throw Error('CONTINUATION_UNAVAILABLE');return continuation(scope);});},
 close(){if(busy)throw Error('RUNTIME_BUSY');if(!closed){store.close();closed=true;}}
 });
 }catch(e){store.close();throw e;}
}
