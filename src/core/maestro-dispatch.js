// Dispatch via injected transport. No live credentials or endpoints.
export function createDispatcher({manager,store,transports,authorize,requireExpectedCommit=false}){
 if(typeof manager?.advance!=='function'||typeof store?.read!=='function'||typeof authorize!=='function')throw Error('INVALID_DISPATCHER');
 return Object.freeze({async dispatch(scope){
  const task=await store.read(scope);
  if(!task||!['tenantId','projectId','runId','key'].every(k=>typeof scope?.[k]==='string'&&scope[k].trim()&&task[k]===scope[k]))throw Error('INVALID_SCOPE');
  if(task.state!=='pending')return {action:'not_dispatched',reason:'NOT_PENDING'};
  const transport=Object.hasOwn(transports??{},task.agent)?transports[task.agent]:null;
  if(typeof transport?.submit!=='function')return {action:'block',reason:'TRANSPORT_UNAVAILABLE'};
  if(await authorize({...scope,agent:task.agent,action:'dispatch'})!==true)return {action:'block',reason:'FORBIDDEN'};
  if((requireExpectedCommit||transport.requiresExpectedCommit===true)&&(!store.expectedCommit||!/^[a-f0-9]{40}$/.test(await store.expectedCommit(scope)??'')))return {action:'block',reason:'MISSING_EXPECTED_COMMIT'};
  const claim=await manager.advance(scope);
  if(claim.action!=='claimed')return claim;
  const current=await store.read(scope);
  if(current?.state!=='running'||current.version!==task.version+1||current.agent!==task.agent)return {action:'block',reason:'CLAIM_NOT_CURRENT'};
  const request=Object.freeze({...scope,agent:task.agent,idempotencyKey:JSON.stringify([scope.tenantId,scope.projectId,scope.runId,scope.key])});
  try{
   if(await authorize({...scope,agent:task.agent,action:'dispatch'})!==true)return {action:'reconcile',reason:'PERMISSION_CHANGED'};
   await transport.submit(request);
   return {action:'reconcile',reason:'SUBMISSION_ATTEMPTED'};
  }catch{return {action:'reconcile',reason:'SUBMISSION_UNCERTAIN'};}
 }});
}
