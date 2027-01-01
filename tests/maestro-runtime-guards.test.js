import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGithubRuntime} from '../src/core/maestro-github-runtime.js';
const scope={tenantId:'t',projectId:'p',runId:'r',key:'k',agent:'architecte',idempotencyKey:JSON.stringify(['t','p','r','k'])};
test('runtime requires a commit resolver',()=>{
 assert.throws(()=>createGithubRuntime({token:'fixture',repository:'owner/repo',ref:'feature/test'}),/MISSING_EXPECTED_COMMIT_RESOLVER/);
});
test('runtime blocks submission and receipt lookup without a valid pinned commit',async()=>{
 for(const value of [null,'invalid']){
  let calls=0;
  const runtime=createGithubRuntime({token:'fixture',repository:'owner/repo',ref:'feature/test',resolveExpectedCommit:()=>value,fetchImpl:()=>{calls++;throw Error('unexpected network');}});
  await assert.rejects(runtime.submit(scope),/MISSING_EXPECTED_COMMIT/);
  await assert.rejects(runtime.lookup(scope),/MISSING_EXPECTED_COMMIT/);
  assert.equal(calls,0);
 }
});
