import {validRepository} from './maestro-github-policy.js';
// GitHub Actions transport contract. Requires an authenticated client and a
// workflow accepting maestro_task as an input and exposing a matching receipt.
export function createGithubTransport({client,repository,ref,workflows}){
 if(!validRepository(repository)||typeof ref!=='string'||!ref.startsWith('feature/')||typeof client?.dispatch!=='function'||typeof client?.lookupReceipt!=='function')throw Error('INVALID_TRANSPORT');
 const allowed=new Map(Object.entries(workflows??{}));
 for(const [agent,file] of allowed)if(!['architecte','eclaireur','sentinelle'].includes(agent)||typeof file!=='string'||!/^[-\w.]+\.ya?ml$/.test(file))throw Error('INVALID_WORKFLOW');
 function target(s){
  if(!['tenantId','projectId','runId','key'].every(k=>typeof s?.[k]==='string'&&s[k].trim())||!allowed.has(s.agent))throw Error('INVALID_SCOPE');
  return {repository,ref,workflow:allowed.get(s.agent),task:{tenantId:s.tenantId,projectId:s.projectId,runId:s.runId,key:s.key,agent:s.agent}};
 }
 return Object.freeze({
  async submit(s){
   const t=target(s);
   if(s.idempotencyKey!==JSON.stringify([s.tenantId,s.projectId,s.runId,s.key]))throw Error('INVALID_IDEMPOTENCY_KEY');
   await client.dispatch({repository,ref,workflow:t.workflow,inputs:{maestro_task:JSON.stringify({...t.task,...(s.expectedCommit?{expectedCommit:s.expectedCommit}:{})})}});
  },
  async lookup(s){return client.lookupReceipt(target(s));}
 });
}
