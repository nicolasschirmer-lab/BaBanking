import {decodeFallbackBinding} from './maestro-fallback-binding.js';
// Explicit active continuation; the circuit owns durable claims and receipt recovery.
export function createFallbackContinuation({store,circuit,authorize,reconcile}){
 if(typeof store?.list!=='function'||typeof circuit?.get!=='function'||typeof circuit?.resume!=='function'||typeof authorize!=='function'||typeof reconcile!=='function')throw Error('INVALID_CONFIGURATION');
 return async function continuePending(scope){
 if(await authorize(scope,'reconcile')!==true)throw Error('FORBIDDEN');
 const pending=store.list(scope).filter(r=>r.status==='reserved');
 if(pending.length>1)throw Error('MULTIPLE_PENDING');
 if(!pending.length)return {status:'nothing-pending'};
 const r=pending[0];
 if(r.tenantId!==scope.tenantId||r.projectId!==scope.projectId||r.runId!==scope.runId)throw Error('INVALID_SCOPE');
 const task={...scope,id:r.id},binding=decodeFallbackBinding(task,r.evidence);
 const target={tenantId:binding.tenantId,projectId:binding.projectId,runId:binding.runId};
 if(await authorize(task,'inspect',target)!==true)throw Error('FORBIDDEN');
 const current=await circuit.get(target);
 if(!current||current.tenantId!==target.tenantId||current.projectId!==target.projectId||current.runId!==target.runId)return {status:'reconciliation-required'};
 if(current.state==='closed')return reconcile(scope);
 if(await authorize(task,'circuit-dispatch',target)!==true)throw Error('FORBIDDEN');
 await circuit.resume(target);
 return reconcile(scope);
 };
}
