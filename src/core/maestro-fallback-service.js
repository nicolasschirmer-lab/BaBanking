import {openFallbackRuntime} from './maestro-fallback-runtime.js';
// Server-owned dependencies only. Each operation binds authorization to its own session.
export function createFallbackService({security,filename,circuit,resolveTask,loadWork,maxAttempts=5}){
 if(typeof security?.resolveFallbackScope!=='function'||typeof security?.authorizeFallback!=='function'||typeof resolveTask!=='function'||typeof loadWork!=='function')throw Error('INVALID_CONFIGURATION');
 return Object.freeze({
 resolveFallbackScope:async args=>{const scope=await security.resolveFallbackScope({...args,action:args.action==='continue'?'reconcile':args.action});if(args.action==='continue'&&!await security.authorizeFallback({credential:args.credential,scope,action:'circuit-dispatch'}))throw Error('FORBIDDEN');return scope;},
 async executeFallback({credential,scope,action}){
 if(!['plan','reconcile','continue'].includes(action))throw Error('FORBIDDEN');
 const current=await security.resolveFallbackScope({credential,projectId:scope.projectId,runId:scope.runId,action:action==='continue'?'reconcile':action});
 if(current.tenantId!==scope.tenantId||current.projectId!==scope.projectId||current.runId!==scope.runId)throw Error('FORBIDDEN');
 const authorize=(s,a,target)=>security.authorizeFallback({credential,scope:s,action:a,target});
 const runtime=openFallbackRuntime({filename,circuit,resolveTask,loadWork,authorize,maxAttempts});
 try{return await (action==='plan'?runtime.step(current):action==='continue'?runtime.continuePending(current):runtime.reconcile(current));}finally{runtime.close();}
 }
 });
}
