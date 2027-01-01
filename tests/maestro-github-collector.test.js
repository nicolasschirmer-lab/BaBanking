import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGithubCollector} from '../src/core/maestro-github-collector.js';
test('collector refuses ambiguous or incomplete search',async()=>{
 const task={tenantId:'t',projectId:'p',runId:'r',key:'k',agent:'architecte'};
 const expected={repository:'owner/repo',ref:'feature/maestro',workflowPath:'.github/workflows/maestro-architecte.yml',commit:'a'.repeat(40)};
 const run=id=>({id,repository:{full_name:expected.repository},head_branch:expected.ref,head_sha:expected.commit,path:expected.workflowPath,event:'workflow_dispatch',status:'completed',conclusion:'success'});
 let runs=[run(1)],complete=true;
 const collector=createGithubCollector({source:{listRuns:async()=>({runs,complete}),readReceipt:async({runId})=>({...task,githubRunId:String(runId),commit:expected.commit,controlResult:'success'})}});
 assert.equal((await collector.collect({task,expected})).controlResult,'success');
 runs.push(run(2));
 await assert.rejects(collector.collect({task,expected}),/AMBIGUOUS_RECEIPTS/);
 complete=false;
 await assert.rejects(collector.collect({task,expected}),/INCOMPLETE_RUN_SEARCH/);
});
