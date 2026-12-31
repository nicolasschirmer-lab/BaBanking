import {TASK_SCOPE_FIELDS,validTaskScope} from './maestro-task-scope.js';
import {planTaskRecovery} from './maestro-task-recovery.js';
import {reconcileTask} from './maestro-task-reconciliation.js';
const roles=new Set(['architecte','eclaireur','sentinelle']);
export function createTaskManager({store,adapters,authorize}){
 if(typeof store?.read!=='function'||typeof store?.claim!=='function'||typeof store?.record!=='function'||typeof authorize!=='function')throw Error('INVALID_MANAGER');
 return Object.freeze({async advance(input){
  if(!validTaskScope(input))throw Error('INVALID_SCOPE');
  const scope=Object.freeze(Object.fromEntries(TASK_SCOPE_FIELDS.map(k=>[k,input[k]])));
  const requestedAgent=input.agent;
  const row=await store.read(scope);
  const task=row?Object.freeze({...row}):null;
  if(!task||!TASK_SCOPE_FIELDS.every(k=>task[k]===scope[k])||!roles.has(task.agent)||(requestedAgent!==undefined&&requestedAgent!==task.agent))throw Error('INVALID_SCOPE');
  const decision=planTaskRecovery([task])[0];
  if(decision.action==='skip')return decision;
  if(await authorize({...scope,agent:task.agent,action:decision.action})!==true)return {action:'block',reason:'FORBIDDEN'};
  const adapter=Object.hasOwn(adapters??{},task.agent)?adapters[task.agent]:null;
  if(typeof adapter?.lookup!=='function'||typeof adapter?.verify!=='function')return {action:'block',reason:'ADAPTER_UNAVAILABLE'};
  if(decision.action==='reconcile'){
   const attempt=typeof store.currentAttempt==='function'?await store.currentAttempt(scope):null;
   if(typeof store.currentAttempt==='function'&&(!Number.isSafeInteger(attempt)||attempt<1))return {action:'block',reason:'LEGACY_ATTEMPT_UNVERIFIED'};
   const correlation=attempt===null?{}:{attempt};
   const result=await reconcileTask({task,lookup:async s=>{const e=await adapter.lookup({...s,tenantId:scope.tenantId,...correlation});return e?.tenantId===scope.tenantId?e:null;},verify:(e,s)=>adapter.verify(e,{...s,tenantId:scope.tenantId,...correlation})});
   if(await authorize({...scope,agent:task.agent,action:'reconcile'})!==true)return {action:'block',reason:'PERMISSION_CHANGED'};
   await store.record(scope,task.version,result);
   return result;
  }
  // Atomic claim must be implemented by the durable store; no external dispatch here.
  if(await store.claim(scope,task.version)!==true)return {action:'block',reason:'STALE_CLAIM'};
  return {action:'claimed',key:task.key,agent:task.agent};
 }});
}
