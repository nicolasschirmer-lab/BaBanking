import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {openFallbackScheduledRuntime} from '../src/core/maestro-fallback-scheduled-runtime.js';
import {openFallbackRetryStore} from '../src/core/maestro-fallback-retry-store.js';
import {createFallbackCycleRecovery} from '../src/core/maestro-fallback-cycle-recovery.js';
const scope={tenantId:'t',projectId:'maestro',runId:'r'};
test('abrupt child exit after synthetic side effect blocks duplicate dispatch until evidenced recovery',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'fallback-process-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const filename=join(dir,'db'),effect=join(dir,'effect');
 const runtimeUrl=new URL('../src/core/maestro-fallback-scheduled-runtime.js',import.meta.url).href;
 const program=`import {openFallbackScheduledRuntime} from ${JSON.stringify(runtimeUrl)};
 import {appendFileSync} from 'node:fs';
 const scope=${JSON.stringify(scope)};
 const runtime=openFallbackScheduledRuntime({filename:${JSON.stringify(filename)},listScopes:()=>[{scope}],authorize:()=>true,execute:()=>{appendFileSync(${JSON.stringify(effect)},'effect\\n',{flush:true});process.exit(73);}});
 await runtime.cycle({now:1});`;
 const child=spawnSync(process.execPath,['--input-type=module','-e',program],{encoding:'utf8',timeout:10000});
 assert.equal(child.status,73,child.stderr);assert.equal(readFileSync(effect,'utf8'),'effect\n');
 let calls=[];const opts={filename,listScopes:()=>[{scope,pending:true}],authorize:()=>true,execute:({action})=>{calls.push(action);assert.equal(action,'continue');return {status:'completed'};}};
 let runtime=openFallbackScheduledRuntime(opts);try{assert.deepEqual(await runtime.cycle({now:2}),{status:'busy'});assert.deepEqual(calls,[]);}finally{runtime.close();}
 const store=openFallbackRetryStore(filename);
 try{
  const owner=store.inspectCycle().owner;
  let reconciled=false;
  const recover=createFallbackCycleRecovery({store,authorizeOperator:()=> 'operator',verifyEvidence:()=>({owner,instanceStopped:child.status===73,workReconciled:reconciled,digest:createHash('sha256').update(readFileSync(effect)).digest('hex')}),clock:()=>3});
  const args={credential:'local-test',owner,evidenceId:'synthetic-effect'};
  await assert.rejects(recover(args),/RECOVERY_EVIDENCE_REQUIRED/);assert.equal(store.inspectCycle().owner,owner);
  reconciled=true;assert.deepEqual(await recover(args),{status:'recovered'});assert.equal(store.inspectCycle(),null);
 }finally{store.close();}
 runtime=openFallbackScheduledRuntime(opts);try{assert.deepEqual(await runtime.cycle({now:4}),{status:'productive',checked:1});assert.deepEqual(calls,['continue']);assert.equal(readFileSync(effect,'utf8'),'effect\n');}finally{runtime.close();}
});
