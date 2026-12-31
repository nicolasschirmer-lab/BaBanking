// MAE-028 — scoped anomaly treatment coordinator. Trusted local adapters only.
// Optional MAE-029 durable store; no external dispatch or production authority.
import {validateAnomalies,assignAnomaly,markFixed,recordRequirementReplay,closeAfterReplay} from './anomaly-registry.js';
import {classifyRecovery} from './maestro-recovery-triage.js';
import {authorize} from './maestro-permissions.js';
import {classifyRefactor} from './maestro-refactor.js';
const id=v=>typeof v==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(v);
const sha=v=>typeof v==='string'&&/^[a-f0-9]{40}$/.test(v);
const hash=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const count=v=>Number.isSafeInteger(v)&&v>=0;
const clone=structuredClone;
const terminal=new Set(['closed','blocked','rejected']);
const roleNames=['maestro','architecte','eclaireur','sentinelle'];
const rules={
 assignment:['maestro','orchestrate','workflow:coordinate','configure',true],
 repair:['architecte','repair','code:propose','propose_fix',true],
 replay:['eclaireur','test','test:execute','test',true],
 qualification:['sentinelle','qualify','qualification:decide','qualify',false]
};
function assert(ok,reason){if(!ok)throw Error(reason);}
const scopeKey=({tenantId,projectId})=>{assert(id(tenantId)&&id(projectId),'INVALID_SCOPE');return tenantId+'/'+projectId;};
const owner=a=>a?.tracking?.events?.at(-1)?.state.assignee??null;
const findAnomaly=(p,run)=>validateAnomalies(p).find(a=>a.id===run.anomalyId);
const findItem=(p,a)=>p.backlog.find(x=>x.ref===a.ref);
export function createMemoryAnomalyStore({projects=[]}={}){
 const records=new Map();
 for(const entry of projects){
  const key=scopeKey(entry);
  assert(!records.has(key)&&entry.project?.id===entry.projectId,'INVALID_PROJECT');
  validateAnomalies(entry.project);
  records.set(key,clone({version:0,project:entry.project,runs:[]}));
 }
 const read=scope=>{const r=records.get(scopeKey(scope));assert(r,'UNKNOWN_SCOPE');return clone(r);};
 function compareAndSwap({tenantId,projectId,expectedVersion,project,runs}){
  const key=scopeKey({tenantId,projectId}),old=records.get(key);
  assert(old&&old.version===expectedVersion,'STALE_RECORD');
  assert(project?.id===projectId&&(project.qualityRevision??0)>=(old.project.qualityRevision??0)&&Array.isArray(runs)&&new Set(runs.map(r=>r.runId)).size===runs.length&&runs.every(r=>r.tenantId===tenantId&&r.projectId===projectId&&id(r.runId))&&count(old.version+1),'INVALID_RECORD');
  validateAnomalies(project);
  const next=clone({version:old.version+1,project,runs});records.set(key,next);return clone(next);
 }
 return Object.freeze({read,compareAndSwap});
}
export function createAnomalyCircuit({store,registry,resolveGrant,adapters,clock=Date.now}={}){
 assert(typeof store?.read==='function'&&typeof store?.compareAndSwap==='function'&&typeof registry?.can==='function'&&typeof resolveGrant==='function'&&typeof clock==='function'&&['repair','replay','qualification'].every(k=>typeof adapters?.[k]==='function'),'INVALID_CONFIG');
 const durable=typeof store.recordReceipt==='function'&&typeof store.readReceipt==='function';
 const now=()=>{const t=clock();assert(count(t)&&t<=8640000000000000,'INVALID_CLOCK');return t;};
 const stamp=(r,phase,at)=>({at:new Date(at).toISOString(),actor:r.roles[rules[phase][0]]});
 function journal(r,phase,event,at){assert(!r.history.length||at>=r.history.at(-1).atMs,'CLOCK_REVERSED');r.history.push({phase,event,actor:r.roles[rules[phase][0]],atMs:at,attempt:r.attempts});}
 async function permitted(r,phase){
  const [role,cap,permission,action,automatic]=rules[phase];
  const scope={tenantId:r.tenantId,projectId:r.projectId,subjectId:r.roles[role]};
  assert(registry.can(role,cap,permission),'AGENT_UNAVAILABLE');
  const grant=await resolveGrant({...scope,action});
  assert(registry.can(role,cap,permission),'AGENT_UNAVAILABLE');
  const result=authorize({grant,request:{...scope,action,automatic,costCents:0,prechecksPassed:true,recoveryVerified:true,authorId:r.roles.architecte},nowMs:now()});
  assert(result.allowed,'PERMISSION_'+result.reason);
 }
 const locate=(rec,scope)=>{assert(id(scope.runId),'INVALID_RUN');const r=rec.runs.find(x=>x.runId===scope.runId);assert(r,'UNKNOWN_RUN');return r;};
 function save(scope,rec){return store.compareAndSwap({tenantId:scope.tenantId,projectId:scope.projectId,expectedVersion:rec.version,project:rec.project,runs:rec.runs});}
 async function start(input){
  const {tenantId,projectId,runId,anomalyId,baseCommit,suiteHash,minPassed,maxAttempts,candidate,roles}=input??{};
  const scope={tenantId,projectId,runId};
  scopeKey(scope);
  assert(id(runId)&&typeof anomalyId==='string'&&anomalyId.trim()&&sha(baseCommit)&&hash(suiteHash)&&count(minPassed)&&minPassed>0&&count(maxAttempts)&&maxAttempts>=1&&maxAttempts<=5&&roles&&roleNames.every(k=>id(roles[k]))&&new Set(roleNames.map(k=>roles[k])).size===4,'INVALID_RUN');
  const risk=classifyRefactor(candidate);
  assert(risk.status==='autonomous_proposal','RISK_'+risk.reason);
  const rec=await store.read(scope),a=validateAnomalies(rec.project).find(x=>x.id===anomalyId);
  assert(a?.status==='Ouverte'&&(owner(a)===null||owner(a)==='architecte'),'ANOMALY_UNAVAILABLE');
  assert(!rec.runs.some(r=>r.runId===runId||r.anomalyId===anomalyId&&!terminal.has(r.state)),'DUPLICATE_RUN');
  // One active treatment per requirement: the shared replay record is requirement-scoped.
  assert(!rec.runs.some(r=>!terminal.has(r.state)&&findAnomaly(rec.project,r)?.ref===a.ref),'REQUIREMENT_BUSY');
  const r={...scope,anomalyId,ref:a.ref,roles:Object.fromEntries(roleNames.map(k=>[k,roles[k]])),baseCommit,suiteHash,minPassed,maxAttempts,risk,branch:'repair/'+projectId+'/'+runId,state:'repair',attempts:0,proposal:null,replay:null,decision:null,task:null,history:[],attemptRecords:[],productionAuthorized:false};
  await permitted(r,'assignment');
  const at=now();assignAnomaly(rec.project,anomalyId,'architecte',stamp(r,'assignment',at));
  journal(r,'assignment','ASSIGNED',at);rec.runs.push(r);
  return clone(locate(await save(scope,rec),scope));
 }
 function checkCurrent(p,r,phase){
  const a=findAnomaly(p,r);
  assert(a?.ref===r.ref&&owner(a)==='architecte'&&a.status===(phase==='repair'?'Ouverte':'À rejouer'),'ANOMALY_CHANGED');
  if(phase!=='repair')assert(r.proposal?.fixedAt===a.fixedAt,'CORRECTION_CHANGED');
  if(phase==='qualification'){
   const x=findItem(p,a);
   assert(x?.test?.status==='Réussi'&&x.testRevision===r.replay?.testRevision&&x.test.evidence==='sha256:'+r.replay.reportHash,'REPLAY_CHANGED');
  }
  return a;
 }
 function output(p,r,phase,result,at){
  assert(result&&result.taskKey===r.task.key,'INVALID_TASK_RESULT');
  const a=checkCurrent(p,r,phase),meta=stamp(r,phase,at);
  if(phase==='repair'){
   assert(result.baseCommit===r.baseCommit&&sha(result.commit)&&result.commit!==r.baseCommit&&!r.attemptRecords.some(x=>x.proposal.commit===result.commit)&&result.branch===r.branch&&hash(result.diffHash)&&hash(result.recoveryHash)&&result.isolated===true&&result.recoveryVerified===true&&result.contractsPreserved===true&&result.externalActions===false&&typeof result.correction==='string'&&result.correction.trim(),'INVALID_PROPOSAL');
   markFixed(p,a.id,result.correction,meta);
   r.proposal={commit:result.commit,branch:result.branch,diffHash:result.diffHash,recoveryHash:result.recoveryHash,fixedAt:findAnomaly(p,r).fixedAt,correction:result.correction.trim()};r.replay=null;r.state='replay';
   journal(r,phase,'CORRECTION_PROPOSED',at);
  }else if(phase==='replay'){
   assert(result.commit===r.proposal.commit&&result.suiteHash===r.suiteHash&&hash(result.reportHash)&&[result.passed,result.failed,result.skipped].every(count)&&typeof result.targetPassed==='boolean'&&typeof result.contractsVerified==='boolean','INVALID_REPLAY');
   const failed=result.failed>0||!result.targetPassed||!result.contractsVerified;
   const successful=!failed&&result.passed>=r.minPassed&&result.skipped===0;
   const status=successful?'Réussi':failed?'Échec':'Bloqué';
   const revision=recordRequirementReplay(p,a.id,{status,evidence:'sha256:'+result.reportHash},meta);
   r.replay={commit:result.commit,suiteHash:result.suiteHash,reportHash:result.reportHash,passed:result.passed,failed:result.failed,skipped:result.skipped,targetPassed:result.targetPassed,contractsVerified:result.contractsVerified,testRevision:revision};
   r.attemptRecords.push(clone({proposal:r.proposal,replay:r.replay}));
   r.state=successful?'qualification':failed&&r.attempts<r.maxAttempts?'repair':'blocked';
   journal(r,phase,successful?'REPLAY_PASSED':r.state==='repair'?'RETRY_REQUIRED':failed?'ATTEMPTS_EXHAUSTED':'COVERAGE_INCOMPLETE',at);
  }else{
   assert(result.commit===r.proposal.commit&&result.testReportHash===r.replay.reportHash&&hash(result.decisionHash)&&typeof result.approved==='boolean','INVALID_QUALIFICATION');
   r.decision={approved:result.approved,commit:result.commit,testReportHash:result.testReportHash,decisionHash:result.decisionHash,qualifier:r.roles.sentinelle};
   if(result.approved)closeAfterReplay(p,a.id,meta);
   r.state=result.approved?'closed':'rejected';journal(r,phase,result.approved?'GO_CLOSURE':'NO_GO',at);
  }
  r.task=null;
 }
 async function step(scope){
  let rec=await store.read(scope),r=locate(rec,scope),phase=r.state;
  if(terminal.has(phase)||phase==='inflight')return clone(r);
  assert(['repair','replay','qualification'].includes(phase),'INVALID_STATE');
  // Claim before calling an adapter. CAS prevents simultaneous duplicate dispatch.
  try{checkCurrent(rec.project,r,phase);await permitted(r,phase);}
  catch(e){r.state='blocked';journal(r,phase,'PRECONDITION_REFUSED',now());return clone(locate(await save(scope,rec),scope));}
  if(phase==='repair'){assert(r.attempts<r.maxAttempts,'ATTEMPTS_EXHAUSTED');r.attempts++;}
  r.task={key:[r.tenantId,r.projectId,r.runId,phase,r.attempts].join('/'),phase,claimVersion:rec.version+1,projectRevision:rec.project.qualityRevision??0};
  r.state='inflight';journal(r,phase,'DISPATCHED',now());
  try{rec=await save(scope,rec);}catch(e){
   if(e?.message!=='STALE_RECORD')throw e;
   // Another writer won the claim. Return its current state; never dispatch from this stale attempt.
   return clone(locate(await store.read(scope),scope));
  }
  r=locate(rec,scope);
  const a=findAnomaly(rec.project,r);
  const task=clone({taskKey:r.task.key,tenantId:r.tenantId,projectId:r.projectId,runId:r.runId,anomalyId:r.anomalyId,ref:a.ref,title:a.title,attempt:r.attempts,baseCommit:r.baseCommit,branch:r.branch,expectedSuiteHash:r.suiteHash,proposal:r.proposal,replay:r.replay,subjectId:r.roles[rules[phase][0]]});
  if(durable){
   let result;
   // An interrupted or failed adapter may already have performed a side effect.
   // Preserve the claim, even on an exception; never dispatch this task again.
   try{result=await adapters[phase](task);}catch(e){return clone(locate(await store.read(scope),scope));}
   // If the adapter persisted a receipt itself, the identical insert is idempotent.
   // A storage failure or conflicting receipt is not converted into a new attempt.
   const saved=await store.recordReceipt({...scope,taskKey:task.taskKey,result});
   return finish(scope,rec,saved.result,false);
  }
  let result;
  try{result=await adapters[phase](task);}catch(e){
   r.state='blocked';journal(r,phase,'RESULT_REFUSED_OR_ADAPTER_FAILED',now());
   return clone(locate(await save(scope,rec),scope));
  }
  return finish(scope,rec,result,false);
 }
 async function finish(scope,rec,result,recovered){
  const r=locate(rec,scope),phase=r.task?.phase;
  assert(r.state==='inflight'&&r.task.claimVersion===rec.version&&(rec.project.qualityRevision??0)===r.task.projectRevision,'CLAIM_NOT_CURRENT');
  const working=clone(rec),w=locate(working,scope);
  try{
   if(recovered)await permitted(w,'assignment');
   await permitted(w,phase);
   if(recovered)journal(w,phase,'RECOVERED_RECEIPT',now());
   output(working.project,w,phase,result,now());
  }catch(e){
   r.state='blocked';journal(r,phase,'RESULT_REFUSED_OR_ADAPTER_FAILED',now());
   try{return clone(locate(await save(scope,rec),scope));}catch(conflict){
    if(conflict?.message!=='STALE_RECORD')throw conflict;
    // Do not turn a refused finalization into a successful result from another writer.
    throw Error('CLAIM_NOT_CURRENT');
   }
  }
  try{return clone(locate(await save(scope,working),scope));}catch(e){
   if(e?.message!=='STALE_RECORD')throw e;
   // A concurrent finalizer may already have consumed this receipt. Never overwrite its decision.
   const latest=await store.read(scope),current=locate(latest,scope);
   if(current.state==='inflight'&&current.task?.key===r.task.key)throw Error('CLAIM_NOT_CURRENT');
   return clone(current);
  }
 }
 async function recoveryStatus(scope){
  const rec=await store.read(scope),r=locate(rec,scope);
  await permitted(r,'assignment');
  const receipt=durable&&r.state==='inflight'?await store.readReceipt({...scope,taskKey:r.task.key}):null;
  await permitted(r,'assignment');
  // Re-read after asynchronous authorization and receipt lookup. Never present a stale claim as actionable.
  const latest=await store.read(scope);
  if(latest.version!==rec.version||(latest.project.qualityRevision??0)!==(rec.project.qualityRevision??0))return 'MANUAL_STALE_CLAIM';
  return classifyRecovery({run:r,receipt,version:rec.version,projectRevision:rec.project.qualityRevision??0});
 }
 async function reconcile(scope){
  assert(durable,'DURABLE_STORE_REQUIRED');
  const rec=await store.read(scope),r=locate(rec,scope);
  if(r.state!=='inflight')return clone(r);
  const receipt=await store.readReceipt({...scope,taskKey:r.task.key});
  if(!receipt)return clone(r); // Unknown outcome. No timeout/retry guessing.
  assert(receipt.claimVersion===r.task.claimVersion,'RECEIPT_SCOPE_MISMATCH');
  return finish(scope,rec,receipt.result,true);
 }
 async function resume(scope){
  const r=await reconcile(scope);
  if(terminal.has(r.state)||r.state==='inflight')return r;
  return run(scope);
 }
 async function run(scope){
  let r;
  for(let i=0;i<16;i++){r=await step(scope);if(terminal.has(r.state)||r.state==='inflight')return r;}
  throw Error('CIRCUIT_LIMIT');
 }
 return Object.freeze({start,step,run,reconcile,resume,recoveryStatus,get:async scope=>clone(locate(await store.read(scope),scope))});
}
