import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGithubCollector} from '../src/core/maestro-github-collector.js';
const task={tenantId:'t',projectId:'p',runId:'r',key:'k',agent:'architecte'};
const expected={repository:'owner/repo',ref:'feature/test',workflowPath:'.github/workflows/maestro-architecte.yml',commit:'a'.repeat(40)};
const run={id:1,repository:{full_name:expected.repository},head_branch:expected.ref,head_sha:expected.commit,path:expected.workflowPath,event:'workflow_dispatch',status:'completed',conclusion:'success'};
test('collector ignores irrelevant runs and rejects duplicate metadata',async()=>{
 let runs=[null,...[{head_sha:'bad'},{head_branch:'main'},{path:'other'},{event:'push'},{status:'in_progress'}].map(p=>({...run,...p}))],reads=0;
 const collector=createGithubCollector({source:{listRuns:()=>({runs,complete:true}),readReceipt:()=>{reads++;return null;}}});
 assert.equal(await collector.collect({task,expected}),null);assert.equal(reads,0);
 runs=[run,run];await assert.rejects(collector.collect({task,expected}),/DUPLICATE_RUN_METADATA/);assert.equal(reads,1);
});
test('collector rejects invalid configuration and bounded search overflow',async()=>{
 const source={listRuns:()=>({runs:[run,run],complete:true}),readReceipt:()=>null};
 for(const maxRuns of [0,101,1.5])assert.throws(()=>createGithubCollector({source,maxRuns}),/INVALID_COLLECTOR/);
 const collector=createGithubCollector({source,maxRuns:1});await assert.rejects(collector.collect({task,expected}),/INCOMPLETE_RUN_SEARCH/);
});
