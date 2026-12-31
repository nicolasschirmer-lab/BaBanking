import {classifyFallbackRecovery} from './maestro-fallback-recovery.js';
import {encodeFallbackBinding} from './maestro-fallback-binding.js';
import {selectNextWork} from './maestro-blocker-policy.js';
// Trusted local coordinator. Dispatch must enforce its own authorization and idempotency.
export function createFallbackCoordinator({store,authorize,dispatch,recover,resolveTask,maxAttempts=5}){
 if(!store||!['list','reserve','finalize'].every(k=>typeof store[k]==='function')||typeof authorize!=='function'||typeof dispatch!=='function'||(resolveTask!==undefined&&typeof resolveTask!=='function')||!Number.isInteger(maxAttempts)||maxAttempts<1)throw Error('INVALID_CONFIGURATION');
 return Object.freeze({async reconcile(scope){
  if(await authorize(scope,'plan')!==true)throw Error('FORBIDDEN');
  const pending=store.list(scope).filter(r=>r.status==='reserved');
  if(!pending.length)return {status:'nothing-to-reconcile'};
  if(pending.length!==1||typeof recover!=='function')return {status:'reconciliation-required'};
  const id=pending[0].id;
  if(await authorize(scope,'dispatch',id)!==true)throw Error('FORBIDDEN');
  // Recovery is a read-only receipt lookup, never a new dispatch.
  const receipt=await recover({...scope,id});
  if(!receipt||receipt.id!==id||receipt.tenantId!==scope.tenantId||receipt.projectId!==scope.projectId||receipt.runId!==scope.runId||!['completed','failed'].includes(receipt.status)||typeof receipt.evidence!=='string'||!receipt.evidence.trim())return {status:'reconciliation-required'};
  if(await authorize(scope,'dispatch',id)!==true)throw Error('FORBIDDEN');
  if(!store.finalize(scope,id,receipt.status,receipt.evidence))return {status:'reconciliation-required'};
  return {status:receipt.status,id};
 },async step({scope,items,blockers,now,evidence}){
  if(await authorize(scope,'plan')!==true)throw Error('FORBIDDEN');
  const records=store.list(scope);
  if(records.some(r=>r.tenantId!==scope.tenantId))throw Error('INVALID_SCOPE');
  const recovery=classifyFallbackRecovery({...scope,records});
  if(recovery.status==='reconciliation-required')return recovery;
  const decision=selectNextWork({items,blockers,now,attempted:recovery.attempted,maxAttempts});
  if(decision.status!=='selected')return decision;
  if(await authorize(scope,'dispatch',decision.id)!==true)throw Error('FORBIDDEN');
  const task={...scope,id:decision.id};
  const binding=resolveTask?encodeFallbackBinding(task,await resolveTask(task)):evidence;
  if(!store.reserve(scope,decision.id,binding,maxAttempts))return {status:'reconciliation-required'};
  // Any exception or unknown receipt leaves the reservation unresolved.
  if(await authorize(scope,'dispatch',decision.id)!==true)return {status:'reconciliation-required'};
  const receipt=await dispatch(task,binding);
  if(!receipt||receipt.id!==decision.id||receipt.tenantId!==scope.tenantId||receipt.projectId!==scope.projectId||receipt.runId!==scope.runId||!['completed','failed'].includes(receipt.status)||typeof receipt.evidence!=='string'||!receipt.evidence.trim())return {status:'reconciliation-required'};
  if(!store.finalize(scope,decision.id,receipt.status,receipt.evidence))return {status:'reconciliation-required'};
  return {status:receipt.status,id:decision.id};
 }});
}
