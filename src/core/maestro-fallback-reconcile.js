import {decodeFallbackBinding} from './maestro-fallback-binding.js';
// Read-only circuit inspection; never invokes step, run or resume.
export function createFallbackReconciler({store,circuit,resolveTask,authorize}){
 if(!['list','finalize'].every(k=>typeof store?.[k]==='function')||typeof circuit?.get!=='function'||typeof resolveTask!=='function'||typeof authorize!=='function')throw Error('INVALID_CONFIGURATION');
 return async function reconcile(scope){
  if(await authorize(scope,'reconcile')!==true)throw Error('FORBIDDEN');
  const records=store.list(scope);
  const pending=records.filter(r=>r.status==='reserved');
  if(pending.length>1)throw Error('MULTIPLE_PENDING');
  if(!pending.length)return {status:'nothing-pending'};
  const r=pending[0];
  if(r.tenantId!==scope.tenantId||r.projectId!==scope.projectId||r.runId!==scope.runId)throw Error('INVALID_SCOPE');
  const task={...scope,id:r.id};
  // Resolver must return the original immutable reservation mapping.
  const target=decodeFallbackBinding(task,r.evidence);
  if(!target||target.tenantId!==scope.tenantId||target.projectId!==scope.projectId||target.itemId!==r.id||typeof target.runId!=='string'||!target.runId.trim())throw Error('INVALID_TARGET');
  const circuitScope={tenantId:target.tenantId,projectId:target.projectId,runId:target.runId};
  if(await authorize(task,'inspect',circuitScope)!==true)throw Error('FORBIDDEN');
  const result=await circuit.get(circuitScope);
  if(!result||result.tenantId!==target.tenantId||result.projectId!==target.projectId||result.runId!==target.runId||result.state!=='closed'||result.decision?.approved!==true||! /^[a-f0-9]{64}$/.test(result.decision?.decisionHash??''))return {status:'reconciliation-required'};
  if(await authorize(task,'finalize',circuitScope)!==true)throw Error('FORBIDDEN');
  if(!store.finalize(scope,r.id,'completed','sha256:'+result.decision.decisionHash))return {status:'reconciliation-required'};
  return {status:'completed',id:r.id};
 };
}
