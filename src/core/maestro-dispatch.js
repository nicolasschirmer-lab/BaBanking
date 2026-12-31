import {classifyMaestroError} from './maestro-error-policy.js';
import {TASK_SCOPE_FIELDS,validTaskScope,taskScopeKey} from './maestro-task-scope.js';
// Dispatch via injected transport. No live credentials or endpoints.
export function createDispatcher({manager,store,transports,authorize,requireExpectedCommit=false,onDiagnostic}){
 if(typeof manager?.advance!=='function'||typeof store?.read!=='function'||typeof authorize!=='function')throw Error('INVALID_DISPATCHER');
 async function report(scope,agent,error){if(typeof onDiagnostic!=='function')return;try{await onDiagnostic({...Object.fromEntries(TASK_SCOPE_FIELDS.map(k=>[k,scope[k]])),agent,...classifyMaestroError(error)});}catch{/* Diagnostics cannot authorize a retry or alter task state. */}}
 return Object.freeze({async dispatch(scope){
  const task=await store.read(scope);
  if(!task||!validTaskScope(scope)||!TASK_SCOPE_FIELDS.every(k=>task[k]===scope[k]))throw Error('INVALID_SCOPE');
  if(task.state!=='pending')return {action:'not_dispatched',reason:'NOT_PENDING'};
  const transport=Object.hasOwn(transports??{},task.agent)?transports[task.agent]:null;
  if(typeof transport?.submit!=='function')return {action:'block',reason:'TRANSPORT_UNAVAILABLE'};
  if(await authorize({...scope,agent:task.agent,action:'dispatch'})!==true)return {action:'block',reason:'FORBIDDEN'};
  if((requireExpectedCommit||transport.requiresExpectedCommit===true)&&(!store.expectedCommit||!/^[a-f0-9]{40}$/.test(await store.expectedCommit(scope)??'')))return {action:'block',reason:'MISSING_EXPECTED_COMMIT'};
  const claim=await manager.advance(scope);
  if(claim.action!=='claimed')return claim;
  const current=await store.read(scope);
  if(current?.state!=='running'||current.version!==task.version+1||current.agent!==task.agent)return {action:'block',reason:'CLAIM_NOT_CURRENT'};
  const attempt=typeof store.currentAttempt==='function'?await store.currentAttempt(scope):null;
  if(typeof store.currentAttempt==='function'&&(!Number.isSafeInteger(attempt)||attempt!==current.version))return {action:'reconcile',reason:'ATTEMPT_NOT_CURRENT'};
  const request=Object.freeze({...scope,agent:task.agent,...(attempt!==null?{attempt}:{}),idempotencyKey:taskScopeKey(scope)});
  try{
   if(await authorize({...scope,agent:task.agent,action:'dispatch'})!==true)return {action:'reconcile',reason:'PERMISSION_CHANGED'};
   await transport.submit(request);
   return {action:'reconcile',reason:'SUBMISSION_ATTEMPTED'};
  }catch(error){await report(scope,task.agent,error);return {action:'reconcile',reason:'SUBMISSION_UNCERTAIN'};}
 }});
}
