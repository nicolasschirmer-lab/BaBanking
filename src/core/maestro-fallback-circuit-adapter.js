import {decodeFallbackBinding} from './maestro-fallback-binding.js';
// Trusted resolver maps a backlog item to an existing circuit run.
// One step only; nonterminal or uncertain outcomes require reconciliation.
export function createFallbackCircuitAdapter({circuit,resolveTask,authorize}){
 if(typeof circuit?.step!=='function'||typeof resolveTask!=='function'||typeof authorize!=='function')throw Error('INVALID_CONFIGURATION');
 return async function dispatch(task,evidence){
  const target=decodeFallbackBinding(task,evidence);
  if(!target||target.tenantId!==task.tenantId||target.projectId!==task.projectId||target.itemId!==task.id||typeof target.runId!=='string'||!target.runId.trim())throw Error('INVALID_TARGET');
  const scope={tenantId:target.tenantId,projectId:target.projectId,runId:target.runId};
  if(await authorize(task,scope)!==true)throw Error('FORBIDDEN');
  const result=await circuit.step(scope);
  if(!result||result.tenantId!==scope.tenantId||result.projectId!==scope.projectId||result.runId!==scope.runId)return null;
  // Only an independently qualified closure is a successful fallback.
  if(result.state!=='closed'||result.decision?.approved!==true||! /^[a-f0-9]{64}$/.test(result.decision?.decisionHash??''))return null;
  return {...task,status:'completed',evidence:'sha256:'+result.decision.decisionHash};
 };
}
