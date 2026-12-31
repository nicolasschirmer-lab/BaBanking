import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createGitRepairWorkspace} from '../src/core/maestro-agent-git-workspace.js';
import {createRepairHandler} from '../src/core/maestro-agent-repair-handler.js';
test('real Git repair creates isolated candidate and discards rejected changes',async()=>{
 const root=mkdtempSync(join(tmpdir(),'maestro-git-test-'));let session,workspace;
 const git=(cwd,...args)=>execFileSync('git',args,{cwd,encoding:'utf8'}).trim();
 try{
 git(root,'init','-b','main');mkdirSync(join(root,'src'));writeFileSync(join(root,'src/value.js'),'export const value = 0;\n');writeFileSync(join(root,'README.md'),'original\n');
 git(root,'add','.');git(root,'-c','user.name=Test','-c','user.email=test@localhost','commit','-m','initial');const baseCommit=git(root,'rev-parse','HEAD');
 workspace=createGitRepairWorkspace({repository:root,baseCommit,allowedFiles:['src/value.js'],authorize:()=>true});
 const claim={agent:'architecte',operation:'repair',tenantId:'t',projectId:'p'};
 const patch='diff --git a/src/value.js b/src/value.js\n--- a/src/value.js\n+++ b/src/value.js\n@@ -1 +1 @@\n-export const value = 0;\n+export const value = 1;\n';
 let proof;
 const handler=createRepairHandler({authorize:()=>true,workspace,propose:async x=>{session=x.session;return patch;},verify:async({session:s})=>({passed:readFileSync(join(s.root,'src/value.js'),'utf8').includes('= 1;')}),recordEvidence:async e=>{proof=e;return 'receipt';}});
 assert.deepEqual(await handler(claim),{outcome:'success',receipt:'receipt'});assert.notEqual(proof.candidateCommit,baseCommit);assert.equal(git(session.root,'rev-parse','HEAD'),proof.candidateCommit);assert.equal(git(session.root,'remote'),'');assert.equal(git(root,'rev-parse','HEAD'),baseCommit);assert.equal(readFileSync(join(root,'src/value.js'),'utf8'),'export const value = 0;\n');workspace.discard(session);session=null;
 const rejected=createRepairHandler({authorize:()=>true,workspace,propose:async x=>{session=x.session;return patch;},verify:async()=>({passed:false}),recordEvidence:async()=>{throw Error('UNEXPECTED');}});
 await assert.rejects(rejected(claim),/REPAIR_CHECK_FAILED/);assert.equal(existsSync(session.root),false);session=null;
 const forbidden=workspace.open(claim);session=forbidden;assert.throws(()=>workspace.apply(forbidden,'diff --git a/README.md b/README.md\n--- a/README.md\n+++ b/README.md\n@@ -1 +1 @@\n-original\n+changed\n'),/UNSAFE_DIFF/);workspace.discard(forbidden);session=null;
 assert.equal(git(root,'status','--porcelain'),'');
 }finally{if(session&&existsSync(session.root))workspace.discard(session);rmSync(root,{recursive:true,force:true});}
});
