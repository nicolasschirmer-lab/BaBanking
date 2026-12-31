import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGithubSource} from '../src/core/maestro-github-source.js';
test('artifact reader receives only bounded run-linked archives',async()=>{
 let artifact={name:'maestro-receipt',id:9,expired:false,size_in_bytes:100,workflow_run:{id:123}},reads=0;
 const source=createGithubSource({token:'fixture',repository:'owner/repo',fetchImpl:async()=>({status:200,json:async()=>({total_count:1,artifacts:[artifact]})}),readArchive:async x=>{reads++;return x;}});
 const s={repository:'owner/repo',runId:123};
 assert.equal((await source.readReceipt(s)).artifactId,9);
 artifact={...artifact,size_in_bytes:2000000};
 await assert.rejects(source.readReceipt(s),/INVALID_ARTIFACT/);
 artifact={...artifact,size_in_bytes:100,workflow_run:{id:124}};
 await assert.rejects(source.readReceipt(s),/INVALID_ARTIFACT/);
 assert.equal(reads,1);
});
