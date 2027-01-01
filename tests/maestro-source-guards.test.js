import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGithubSource} from '../src/core/maestro-github-source.js';
const repository='owner/repo',target={repository,workflowPath:'.github/workflows/maestro-architecte.yml',ref:'feature/test',commit:'a'.repeat(40)};
test('source rejects unsafe targets without network',async()=>{
 let calls=0;
 const source=createGithubSource({token:'fixture',repository,readArchive:()=>{},fetchImpl:()=>{calls++;}});
 for(const patch of [{repository:'other/repo'},{ref:'main'},{commit:'bad'},{workflowPath:'../bad.yml'}])await assert.rejects(source.listRuns({...target,...patch}),/INVALID_TARGET/);
 for(const runId of [0,-1,1.5])await assert.rejects(source.readReceipt({repository,runId}),/INVALID_RUN/);
 assert.equal(calls,0);
});
test('source fails closed on malformed or incomplete evidence',async()=>{
 let data,status=200,archives=0;
 const source=createGithubSource({token:'fixture',repository,fetchImpl:async()=>({status,json:async()=>data}),readArchive:()=>{archives++;}});
 data={workflow_runs:[],total_count:1};assert.equal((await source.listRuns(target)).complete,false);
 data={workflow_runs:null,total_count:0};await assert.rejects(source.listRuns(target),/INVALID_RUN_LIST/);
 const s={repository,runId:1};
 data={artifacts:[],total_count:1};await assert.rejects(source.readReceipt(s),/INCOMPLETE_ARTIFACT_LIST/);
 data={artifacts:[],total_count:0};assert.equal(await source.readReceipt(s),null);
 const a={name:'maestro-receipt',id:1,expired:false,size_in_bytes:100,workflow_run:{id:1}};
 data={artifacts:[a,a],total_count:2};await assert.rejects(source.readReceipt(s),/AMBIGUOUS_ARTIFACT/);
 for(const patch of [{expired:true},{id:0},{size_in_bytes:1048577},{workflow_run:{id:2}}]){
  data={artifacts:[{...a,...patch}],total_count:1};await assert.rejects(source.readReceipt(s),/INVALID_ARTIFACT/);
 }
 status=403;await assert.rejects(source.listRuns(target),/GITHUB_READ_FAILED/);
 assert.equal(archives,0);
});
