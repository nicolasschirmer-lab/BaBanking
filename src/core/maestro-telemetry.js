// MAE-017 — local, scoped, minimal technical telemetry. No network or business payload.
import {isNonNegativeSafeInteger as nat} from './validation-primitives.js';
const id=v=>typeof v==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,95}$/.test(v);
const positive=v=>nat(v)&&v>0;
const healths=new Set(['healthy','degraded','offline']);
const outcomes=new Set(['success','failure','blocked']);
const baseKeys=['tenantId','projectId','componentId','sequence'];
function exact(o,keys){
 return !!o&&Object.getPrototypeOf(o)===Object.prototype&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
}
export function createTelemetry({tenantId,projectId,componentIds,clock=Date.now,staleAfterMs=120000,windowMs=900000,maxRunSamples=4096,failureAlertCount=3}={}){
 if(!id(tenantId)||!id(projectId)||!Array.isArray(componentIds)||componentIds.length===0||componentIds.length>256||!componentIds.every(id)||new Set(componentIds).size!==componentIds.length||typeof clock!=='function'||!positive(staleAfterMs)||!positive(windowMs)||!positive(maxRunSamples)||maxRunSamples>100000||!positive(failureAlertCount)||failureAlertCount>maxRunSamples)throw Error('Configuration télémétrie invalide.');
 const components=new Map(componentIds.map(componentId=>[componentId,{lastSequence:0,missingSequences:0,heartbeat:null}]));
 let samples=[],lastNow=-1,capacityRejections=0,missingSequences=0;
 const cappedAdd=(a,b)=>a>Number.MAX_SAFE_INTEGER-b?Number.MAX_SAFE_INTEGER:a+b;
 function advance(c,sequence){
  const gap=sequence-c.lastSequence-1;
  c.missingSequences=cappedAdd(c.missingSequences,gap);
  missingSequences=cappedAdd(missingSequences,gap);
  c.lastSequence=sequence;
 }
 function time(){
  const now=clock();
  if(!nat(now)||now<lastNow)throw Error('Horloge de collecte invalide ou régressive.');
  lastNow=now;
  // Receipt-time sliding window: (now - windowMs, now].
  samples=samples.filter(s=>now-s.receivedAt<windowMs);
  return now;
 }
 function validate(e,keys){
  if(!exact(e,keys)||e.tenantId!==tenantId||e.projectId!==projectId||!components.has(e.componentId)||!positive(e.sequence))throw Error('Événement télémétrique invalide ou hors périmètre.');
  const c=components.get(e.componentId);
  if(e.sequence<=c.lastSequence)throw Error('Séquence ancienne ou rejouée.');
  return c;
 }
 function heartbeat(event){
  const c=validate(event,[...baseKeys,'health']);
  if(!healths.has(event.health))throw Error('État technique inconnu.');
  const receivedAt=time();
  advance(c,event.sequence);
  c.heartbeat={receivedAt,health:event.health};
  return {accepted:true,receivedAt};
 }
 function recordRun(event){
  const c=validate(event,[...baseKeys,'outcome','durationMs']);
  if(!outcomes.has(event.outcome)||!nat(event.durationMs)||event.durationMs>86400000)throw Error('Mesure technique invalide.');
  const receivedAt=time();
  if(samples.length>=maxRunSamples){
   capacityRejections=cappedAdd(capacityRejections,1);
   return {accepted:false,reason:'CAPACITY_REACHED',receivedAt};
  }
  advance(c,event.sequence);
  samples.push({componentId:event.componentId,outcome:event.outcome,durationMs:event.durationMs,receivedAt});
  return {accepted:true,receivedAt};
 }
 function snapshot(scope){
  if(!exact(scope,['tenantId','projectId'])||scope.tenantId!==tenantId||scope.projectId!==projectId)throw Error('Consultation télémétrique hors périmètre.');
  const now=time(),alerts=[],rows=[],counts={healthy:0,degraded:0,offline:0,stale:0,unknown:0};
  const totals={success:0,failure:0,blocked:0};
  const metrics=new Map([...components.keys()].map(k=>[k,{success:0,failure:0,blocked:0,sumMs:0,maxMs:null}]));
  for(const s of samples){
   const m=metrics.get(s.componentId);m[s.outcome]++;totals[s.outcome]++;
   m.sumMs+=s.durationMs;m.maxMs=m.maxMs===null?s.durationMs:Math.max(m.maxMs,s.durationMs);
  }
  for(const [componentId,c] of components){
   const h=c.heartbeat,ageMs=h===null?null:now-h.receivedAt;
   const state=h===null?'unknown':ageMs>=staleAfterMs?'stale':h.health;
   counts[state]++;
   const m=metrics.get(componentId),runSamples=m.success+m.failure+m.blocked;
   const add=code=>alerts.push({componentId,code});
   if(state==='unknown')add('NO_HEARTBEAT');
   else if(state==='stale')add('HEARTBEAT_STALE');
   else if(state==='degraded')add('REPORTED_DEGRADED');
   else if(state==='offline')add('REPORTED_OFFLINE');
   if(m.failure>=failureAlertCount)add('RECENT_FAILURES');
   if(m.blocked>0)add('BLOCKED_RUNS');
   if(c.missingSequences>0)add('SEQUENCE_GAP');
   rows.push({componentId,state,lastHeartbeatAt:h?.receivedAt??null,heartbeatAgeMs:ageMs,lastReportedHealth:h?.health??null,missingSequences:c.missingSequences,runSamples,outcomes:{success:m.success,failure:m.failure,blocked:m.blocked},averageDurationMs:runSamples?Math.round(m.sumMs/runSamples):null,maxDurationMs:m.maxMs});
  }
  if(capacityRejections>0)alerts.push({componentId:null,code:'CAPACITY_REACHED'});
  return {schemaVersion:1,tenantId,projectId,observedAt:now,windowMs,staleAfterMs,counts,totals,runSamples:samples.length,capacityRejections,missingSequences,metricsIncomplete:capacityRejections>0||missingSequences>0,components:rows,alerts};
 }
 return Object.freeze({heartbeat,recordRun,snapshot});
}
