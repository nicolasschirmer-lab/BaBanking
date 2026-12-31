import {TASK_IDENTITY_FIELDS,validTaskScope} from './maestro-task-scope.js';
// Metadata and artifact must be retrieved by a trusted authenticated collector.
export function validateGithubReceipt({task,run,artifact,expected}){
 const fields=TASK_IDENTITY_FIELDS;
 if(!validTaskScope(task,{includeAgent:true})||!fields.every(k=>artifact?.[k]===task[k]))return null;
 if(task.attempt!==undefined&&(!Number.isSafeInteger(task.attempt)||task.attempt<1||artifact.attempt!==task.attempt))return null;
 if(!expected||typeof expected.repository!=='string'||typeof expected.ref!=='string'||!expected.ref.startsWith('feature/')||typeof expected.workflowPath!=='string'||!/^([a-f0-9]{40})$/.test(expected.commit??''))return null;
 if(!Number.isSafeInteger(run?.id)||run.id<=0||run.repository?.full_name!==expected.repository||run.head_branch!==expected.ref||run.head_sha!==expected.commit||run.path!==expected.workflowPath||run.event!=='workflow_dispatch'||run.status!=='completed'||String(run.id)!==artifact.githubRunId||artifact.commit!==run.head_sha)return null;
 if(!['success','failure'].includes(run.conclusion)||artifact.controlResult!==run.conclusion)return null;
 return {...Object.fromEntries(fields.map(k=>[k,task[k]])),...(task.attempt!==undefined?{attempt:task.attempt}:{}),outcome:'completed',controlResult:run.conclusion,receipt:'github:'+expected.repository+':'+run.id+':'+run.head_sha};
}
