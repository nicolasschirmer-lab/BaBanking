import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateGithubReceipt} from '../src/core/maestro-github-receipt.js';
test('official failed controls are completed tasks, not successful qualification',()=>{
 const task={tenantId:'t',projectId:'p',runId:'r',key:'k',agent:'sentinelle'};
 const expected={repository:'owner/repo',ref:'feature/maestro',workflowPath:'.github/workflows/maestro-sentinelle.yml',commit:'a'.repeat(40)};
 const run={id:123,repository:{full_name:expected.repository},head_branch:expected.ref,head_sha:expected.commit,path:expected.workflowPath,event:'workflow_dispatch',status:'completed',conclusion:'failure'};
 const artifact={...task,githubRunId:'123',commit:expected.commit,controlResult:'failure'};
 const input={task,expected,run,artifact};
 assert.equal(validateGithubReceipt(input).controlResult,'failure');
 assert.equal(validateGithubReceipt(input).outcome,'completed');
 assert.equal(validateGithubReceipt({...input,artifact:{...artifact,controlResult:'success'}}),null);
 assert.equal(validateGithubReceipt({...input,artifact:{...artifact,tenantId:'other'}}),null);
 assert.equal(validateGithubReceipt({...input,run:{...run,status:'in_progress'}}),null);
});

test('attempt correlation rejects missing, stale and forged identifiers',()=>{
 const task={tenantId:'t',projectId:'p',runId:'r',key:'k',agent:'sentinelle',attempt:4};
 const expected={repository:'owner/repo',ref:'feature/maestro',workflowPath:'.github/workflows/maestro-sentinelle.yml',commit:'a'.repeat(40)};
 const run={id:123,repository:{full_name:expected.repository},head_branch:expected.ref,head_sha:expected.commit,path:expected.workflowPath,event:'workflow_dispatch',status:'completed',conclusion:'success'};
 const artifact={...task,githubRunId:'123',commit:expected.commit,controlResult:'success'};
 assert.equal(validateGithubReceipt({task,expected,run,artifact}).attempt,4);
 for(const attempt of [undefined,1,'4',0,5])assert.equal(validateGithubReceipt({task,expected,run,artifact:{...artifact,attempt}}),null);
});
