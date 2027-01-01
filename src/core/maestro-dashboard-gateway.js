import {validSecurityIdentifier} from './maestro-security-policy.js';
import {buildTaskDashboard} from './maestro-dashboard.js';
export function createDashboardGateway({authenticate,authorize,listTaskScopes,orchestrator}){
 if([authenticate,authorize,listTaskScopes,orchestrator?.status].some(f=>typeof f!=='function'))throw Error('INVALID_GATEWAY');
 return async function readDashboard({credential,projectId}={}){
  const principal=await authenticate(credential);
  if(!principal||typeof principal.tenantId!=='string'||!principal.tenantId.trim()||typeof principal.id!=='string'||!principal.id.trim())throw Error('UNAUTHENTICATED');
  if(!validSecurityIdentifier(projectId))throw Error('INVALID_PROJECT');
  const scope={tenantId:principal.tenantId,projectId};
  if(await authorize({principal,...scope,action:'dashboard:read'})!==true)throw Error('FORBIDDEN');
  const tasks=await listTaskScopes(scope);
  if(!Array.isArray(tasks)||tasks.length>1000)throw Error('INVALID_TASK_LIST');
  const statuses=[];
  for(const task of tasks){
   if(task?.tenantId!==scope.tenantId||task.projectId!==projectId)throw Error('INVALID_TASK_SCOPE');
   if(await authorize({principal,...scope,runId:task.runId,key:task.key,agent:task.agent,action:'task:read'})!==true)throw Error('FORBIDDEN');
   statuses.push(await orchestrator.status(task));
  }
  const current=await authenticate(credential);
  if(!current||current.id!==principal.id||current.tenantId!==scope.tenantId)throw Error('UNAUTHENTICATED');
  if(await authorize({principal:current,...scope,action:'dashboard:read'})!==true)throw Error('FORBIDDEN');
  for(const task of tasks){
   if(await authorize({principal:current,...scope,runId:task.runId,key:task.key,agent:task.agent,action:'task:read'})!==true)throw Error('FORBIDDEN');
  }
  return buildTaskDashboard({...scope,tasks:statuses});
 };
}
