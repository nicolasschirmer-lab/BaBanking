// Never include credential values in validation errors.
export function isLoginResponse(value){
 return value!==null&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===2&&Object.hasOwn(value,'token')&&Object.hasOwn(value,'expiresAt')&&typeof value.token==='string'&&/^[a-f0-9]{64}$/.test(value.token)&&Number.isSafeInteger(value.expiresAt)&&value.expiresAt>0;
}
export function isLogoutResponse(value){
 return value!==null&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===1&&Object.hasOwn(value,'ok')&&value.ok===true;
}

const nonempty=v=>typeof v==='string'&&v.trim().length>0;
const qualities=['GO','NO_GO','UNDETERMINED'];
export function isDashboardResponse(value,scope){
 if(!value||!scope||!nonempty(scope.tenantId)||!nonempty(scope.projectId)||value.tenantId!==scope.tenantId||value.projectId!==scope.projectId||!Array.isArray(value.tasks)||value.tasks.length>1000||value.totalTasks!==value.tasks.length||!value.counts)return false;
 const counts={GO:0,NO_GO:0,UNDETERMINED:0},seen=new Set();
 for(const t of value.tasks){
  if(!t||!nonempty(t.runId)||!nonempty(t.key)||!['architecte','eclaireur','sentinelle'].includes(t.agent)||!['pending','running','reconcile','completed'].includes(t.state)||!qualities.includes(t.quality))return false;
  if(t.expectedCommit!==null&&typeof t.expectedCommit!=='string')return false;
  if(t.receipt!==null&&(!nonempty(t.receipt)||! /^[a-f0-9]{40}$/.test(t.expectedCommit??'')))return false;
  if(t.quality!=='UNDETERMINED'&&(t.state!=='completed'||t.receipt===null))return false;
  const key=JSON.stringify([t.runId,t.key]);if(seen.has(key))return false;seen.add(key);counts[t.quality]++;
 }
 return qualities.every(q=>value.counts[q]===counts[q]);
}

const anomalyOwners={open:'architecte',diagnosing:'architecte',retesting:'eclaireur',qualifying:'sentinelle',qualified:'maestro',closed:null};
const anomalyRules={diagnose:['open','diagnosing','architecte'],repair:['diagnosing','retesting','architecte'],pass:['retesting','qualifying','eclaireur'],fail:['retesting','diagnosing','eclaireur'],approve:['qualifying','qualified','sentinelle'],reject:['qualifying','diagnosing','sentinelle'],close:['qualified','closed','maestro']};
const dateString=v=>typeof v==='string'&&Number.isFinite(Date.parse(v));
export function isAnomaliesResponse(value,scope){
 if(!value||!scope||!nonempty(scope.tenantId)||!nonempty(scope.projectId)||value.tenantId!==scope.tenantId||value.projectId!==scope.projectId||!Array.isArray(value.entries)||value.entries.length>1000)return false;
 const seen=new Set();
 for(const e of value.entries){
  if(!e||e.tenantId!==scope.tenantId||e.projectId!==scope.projectId||!nonempty(e.id)||seen.has(e.id)||![e.agent,e.code,e.category].every(nonempty)||!Object.hasOwn(anomalyOwners,e.status)||e.assignee!==anomalyOwners[e.status]||!Number.isSafeInteger(e.version)||e.version<0||!Number.isSafeInteger(e.occurrences)||e.occurrences<1||!dateString(e.firstSeen)||!dateString(e.lastSeen)||!Array.isArray(e.history)||e.history.length!==e.occurrences)return false;
  seen.add(e.id);
  if(e.history.some(h=>!h||!nonempty(h.runId)||!nonempty(h.key)||!dateString(h.at)))return false;
  const lifecycle=e.lifecycle===undefined?[]:e.lifecycle;if(!Array.isArray(lifecycle))return false;
  let state='open';
  for(const t of lifecycle){
   if(!t||t.from!==state||!dateString(t.at)||!nonempty(t.actor))return false;
   if(t.action==='recurrence'){if(!['closed','qualified','qualifying','retesting'].includes(state)||t.to!=='open'||t.actor!=='maestro'||t.evidence!==null)return false;}
   else {const rule=Object.hasOwn(anomalyRules,t.action)?anomalyRules[t.action]:null;if(!rule||rule[0]!==state||rule[1]!==t.to||rule[2]!==t.role||!nonempty(t.evidence))return false;}
   state=t.to;
  }
  if(state!==e.status)return false;
 }
 return true;
}

const natural=v=>Number.isSafeInteger(v)&&v>=0;
const scoped=(v,s)=>!!v&&!!s&&nonempty(s.tenantId)&&nonempty(s.projectId)&&v.tenantId===s.tenantId&&v.projectId===s.projectId;
const statusValid=s=>!!s&&['active','inFlight','journalHealthy','telemetryHealthy','closed'].every(k=>typeof s[k]==='boolean')&&natural(s.intervalMs)&&s.intervalMs>=1000&&s.intervalMs<=86400000;
const agentNames=['architecte','eclaireur','sentinelle','maestro'];
const agentRows=(rows,check)=>Array.isArray(rows)&&rows.length===4&&new Set(rows.map(r=>r?.agent)).size===4&&rows.every(r=>r&&agentNames.includes(r.agent)&&check(r));
export function isSupervisionResponse(v,s){
 return scoped(v,s)&&statusValid(v.status)&&(v.securityAuditAvailable===undefined||typeof v.securityAuditAvailable==='boolean')&&Array.isArray(v.history)&&v.history.length<=100&&v.history.every(e=>e&&dateString(e.at)&&(e.state==='completed'?natural(e.processed):e.state==='blocked'?e.reason==='FORBIDDEN':e.state==='failed'&&e.reason==='SCHEDULER_TICK_FAILED'))&&
 (v.agents===undefined||agentRows(v.agents,r=>typeof r.configured==='boolean'&&r.availability==='unknown'&&[r.reserved,r.claimed,r.completed].every(natural)&&(r.lastMissionAt===null||dateString(r.lastMissionAt))))&&
 (v.telemetry===undefined||agentRows(v.telemetry,r=>natural(r.communications)&&natural(r.errors)&&r.errors<=r.communications&&(r.communications===0?r.communicationSuccessRate===null&&r.meanResponseMs===null&&r.lastCommunicationAt===null:r.communicationSuccessRate===(r.communications-r.errors)/r.communications&&Number.isFinite(r.meanResponseMs)&&r.meanResponseMs>=0&&dateString(r.lastCommunicationAt))));
}
export function isSupervisionControlResponse(v,s){return scoped(v,s)&&typeof v.changed==='boolean'&&statusValid(v.status);}
