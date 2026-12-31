// Real Git/Node fixture, isolated temporary repository, no remotes.
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {createAnomalyCircuit,createMemoryAnomalyStore} from '../src/core/maestro-anomaly-circuit.js';
import {openSqliteAnomalyStore} from '../src/core/maestro-anomaly-sqlite.js';
import {defaultRegistry} from '../src/core/maestro-registry.js';
import {reportAnomaly} from '../src/core/anomaly-registry.js';
const dir=mkdtempSync(join(tmpdir(),'mae028-'));
const durable=process.argv.includes('--sqlite'),dbDir=durable?mkdtempSync(join(tmpdir(),'mae029-')):null;
let disk=null;
const digest=value=>createHash('sha256').update(value).digest('hex');
function execute(cmd,args,allowFailure=false){
 const r=spawnSync(cmd,args,{cwd:dir,encoding:'utf8',timeout:15000});
 if(r.error||!Number.isInteger(r.status)||!allowFailure&&r.status!==0)throw Error(cmd+' failed: '+(r.error??r.stderr));
 return {status:r.status,stdout:r.stdout,stderr:r.stderr};
}
const git=(...args)=>execute('git',args).stdout.trim();
const tests=()=>execute(process.execPath,['--test','--test-reporter=tap','calc.test.mjs'],true);
function counts(r){const value=k=>{const m=r.stdout.match(new RegExp('^# '+k+' (\\d+) $'.replace(' $','$'),'m'));assert.ok(m,'Missing TAP '+k);return Number(m[1]);};return {passed:value('pass'),failed:value('fail'),skipped:value('skipped')};}
try{
 git('init','-b','main');git('config','user.email','fixture@example.invalid');git('config','user.name','Local fixture');
 writeFileSync(join(dir,'calc.mjs'),'export const double=x=>x+2;\n');
 writeFileSync(join(dir,'calc.test.mjs'),"import test from 'node:test';import assert from 'node:assert/strict';import {double} from './calc.mjs';\ntest('double five',()=>assert.equal(double(5),10));\ntest('double two',()=>assert.equal(double(2),4));\n");
 git('add','.');git('commit','-m','Buggy isolated fixture');
 const baseCommit=git('rev-parse','HEAD'),suiteHash=digest(readFileSync(join(dir,'calc.test.mjs'))),baseline=tests(),before=counts(baseline);
 assert.notEqual(baseline.status,0);assert.equal(before.failed,1);
 const baselineHash=digest(baseline.stdout);
 const project={id:'demo',qualityRevision:0,backlog:[{ref:'REQ-1',status:'En cours',test:{status:'Échec',evidence:'sha256:'+baselineHash}}],anomalies:[]};
 reportAnomaly(project,{id:'ANO-1',ref:'REQ-1',title:'Double incorrect',priority:'P1'});
 const scope={tenantId:'fixture',projectId:'demo',runId:'R1'},roles={maestro:'coord',architecte:'repair-slot',eclaireur:'test-slot',sentinelle:'qualify-slot'};
 const store=durable?(disk=openSqliteAnomalyStore({filename:join(dbDir,'private.sqlite3')})):createMemoryAnomalyStore({projects:[{...scope,project}]});
 if(durable)store.register({...scope,project});
 const registry=defaultRegistry();
 for(const role of Object.keys(roles))registry.setAvailable(role,true);
 const resolveGrant=({subjectId,tenantId,projectId,action})=>({subjectId,tenantId,projectId,actions:[action],revoked:false,expiresAt:Date.now()+60000,level:'supervised',remainingBudgetCents:0});
 const circuit=createAnomalyCircuit({store,registry,resolveGrant,adapters:{
  repair(t){
   assert.equal(git('rev-parse','HEAD'),t.baseCommit);git('checkout','-b',t.branch);writeFileSync(join(dir,'calc.mjs'),'export const double=x=>x*2;\n');git('add','calc.mjs');git('commit','-m','Correct double');
   const commit=git('rev-parse','HEAD'),diff=git('diff',baseCommit,commit),recovery=git('show',baseCommit+':calc.mjs');
   assert.equal(git('remote'),'');assert.equal(git('rev-parse','main'),baseCommit);
   return {taskKey:t.taskKey,baseCommit,commit,branch:t.branch,diffHash:digest(diff),recoveryHash:digest(recovery),isolated:true,recoveryVerified:recovery==='export const double=x=>x+2;',contractsPreserved:digest(readFileSync(join(dir,'calc.test.mjs')))===suiteHash,externalActions:false,correction:'Remplacer addition par multiplication.'};
  },
  replay(t){
   assert.equal(git('rev-parse','HEAD'),t.proposal.commit);const r=tests(),c=counts(r);
   return {taskKey:t.taskKey,commit:t.proposal.commit,suiteHash:digest(readFileSync(join(dir,'calc.test.mjs'))),reportHash:digest(r.stdout),...c,targetPassed:r.status===0,contractsVerified:git('status','--porcelain')===''};
  },
  qualification(t){
   assert.equal(git('rev-parse','HEAD'),t.proposal.commit);const r=tests(),c=counts(r);
   return {taskKey:t.taskKey,commit:t.proposal.commit,testReportHash:t.replay.reportHash,decisionHash:digest(r.stdout),approved:r.status===0&&c.passed===2&&c.failed===0&&c.skipped===0&&digest(readFileSync(join(dir,'calc.test.mjs')))===suiteHash&&git('rev-parse','main')===baseCommit&&git('remote')===''};
  }
 }});
 await circuit.start({...scope,anomalyId:'ANO-1',baseCommit,suiteHash,minPassed:2,maxAttempts:2,roles,candidate:{category:'maintainability',scopeVerified:true,projectBranchOnly:true,reversible:true,businessChange:false,sharedCore:false,securityChange:false,dataMigration:false,productionChange:false,irreversible:false,costCents:0}});
 const r=await circuit.run(scope),final=store.read(scope).project;
 assert.equal(r.state,'closed');assert.equal(final.anomalies[0].status,'Clôturée');assert.equal(final.backlog[0].status,'En cours');assert.equal(r.productionAuthorized,false);
 let persistence=null;
 if(durable){disk.close();disk=openSqliteAnomalyStore({filename:join(dbDir,'private.sqlite3')});persistence=disk.verify();assert.equal(disk.read(scope).runs[0].state,'closed');assert.equal(persistence.receipts,3);}
 console.log(JSON.stringify({persistence,fixture:'local synthetic Git repository; trusted scripted adapters',baseline:before,corrected:{passed:r.replay.passed,failed:r.replay.failed,skipped:r.replay.skipped},qualification:r.decision.approved,anomaly:final.anomalies[0].status,delivery:final.backlog[0].status,history:r.history.map(x=>x.event),mainUnchanged:git('rev-parse','main')===baseCommit,remote:git('remote'),productionAuthorized:r.productionAuthorized},null,2));
}finally{disk?.close();if(dbDir)rmSync(dbDir,{recursive:true,force:true});rmSync(dir,{recursive:true,force:true});}
