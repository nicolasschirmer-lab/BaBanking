import {classifyMaestroError} from './maestro-error-policy.js';
import {createGithubRuntime} from './maestro-github-runtime.js';
import {createAgentAdapter} from './maestro-agent-adapter.js';
import {createTaskManager} from './maestro-task-manager.js';
import {createDispatcher} from './maestro-dispatch.js';
import {validTaskScope,TASK_IDENTITY_FIELDS} from './maestro-task-scope.js';
const agents=['architecte','eclaireur','sentinelle'];
export function createMaestroOrchestrator({store,authorize,token,repository,ref,fetchImpl,onDiagnostic}){
 if(!['read','register','bindCommit','expectedCommit','history','claim','record'].every(k=>typeof store?.[k]==='function')||typeof authorize!=='function')throw Error('INVALID_ORCHESTRATOR');
 const runtime=createGithubRuntime({token,repository,ref,fetchImpl,resolveExpectedCommit:s=>store.expectedCommit(s)});
 const adapters=Object.fromEntries(agents.map(agent=>[agent,createAgentAdapter({agent,transport:runtime,verifyReceipt:async(e,s)=>{
  const commit=await store.expectedCommit(s);
  return /^[a-f0-9]{40}$/.test(commit??'')&&e.outcome==='completed'&&['success','failure'].includes(e.controlResult)&&typeof e.receipt==='string'&&e.receipt.startsWith('github:'+repository+':')&&e.receipt.endsWith(':'+commit);
 }})]));
 const manager=createTaskManager({store,adapters,authorize});
 const dispatcher=createDispatcher({manager,store,authorize,onDiagnostic,transports:Object.fromEntries(agents.map(a=>[a,runtime]))});
 async function allowed(s,action){
  if(!validTaskScope(s,{includeAgent:true,maxLength:256})||!agents.includes(s.agent))throw Error('INVALID_SCOPE');
  const scope=Object.freeze(Object.fromEntries(TASK_IDENTITY_FIELDS.map(k=>[k,s[k]])));
  if(await authorize({...scope,action})!==true)throw Error('FORBIDDEN');
  return scope;
 }
 async function existing(s,action){
  const scope=await allowed(s,action);
  const task=await store.read(scope);
  if(!task||task.agent!==scope.agent)throw Error('INVALID_TASK');
  return {scope,task};
 }
 return Object.freeze({
  async prepare(s,commit){
   const scope=await allowed(s,'prepare');
   if(!/^[a-f0-9]{40}$/.test(commit??''))throw Error('INVALID_COMMIT');
   const old=await store.read(scope);
   if(old&&old.agent!==scope.agent)throw Error('INVALID_TASK');
   if(!old)await store.register(scope);
   await store.bindCommit(scope,commit);
   return store.read(scope);
  },
  async advance(s){
   const {scope,task}=await existing(s,'advance');
   const result=await (task.state==='pending'?dispatcher.dispatch(scope):manager.advance(scope));
   if(result.reason==='LEGACY_ATTEMPT_UNVERIFIED'&&typeof onDiagnostic==='function'){
    try{await onDiagnostic({...scope,...classifyMaestroError(result.reason)});}
    catch{return {...result,diagnosticRecorded:false};}
   }
   return result;
  },
  async authorizeRetry(s,{actor,expectedVersion}={}){
   if(typeof actor!=='string'||!actor.trim()||actor.length>256||!Number.isSafeInteger(expectedVersion)||expectedVersion<0)throw Error('INVALID_RETRY_REQUEST');
   const {scope,task}=await existing(s,'retry');
   if(task.version!==expectedVersion||task.state!=='reconcile')throw Error('STALE_RETRY');
   if(typeof store.authorizeRetry!=='function')throw Error('RETRY_UNAVAILABLE');
   if(await authorize({...scope,actor,action:'authorize_retry',receipt:task.receipt})!==true)throw Error('FORBIDDEN');
   return store.authorizeRetry(scope,expectedVersion,{actor,authorize:current=>current.version===expectedVersion&&current.agent===scope.agent&&current.receipt===task.receipt});
  },
  async status(s){
   const {scope,task}=await existing(s,'read');
   const history=await store.history(scope);
   const verdict=history.findLast(e=>e.decision?.action==='confirm')?.decision?.controlResult;
   return {...task,expectedCommit:await store.expectedCommit(scope),quality:task.state==='completed'&&verdict==='success'?'GO':task.state==='completed'&&verdict==='failure'?'NO_GO':'UNDETERMINED'};
  }
 });
}
