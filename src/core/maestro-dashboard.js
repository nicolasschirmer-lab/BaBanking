// MAE-007 — scoped dashboard projection, no UI or external access.
import {isNonEmptyString as valid} from './validation-primitives.js';
const states=['pending','testing','repair','qualification','qualified','blocked'];
export function buildDashboard({tenantId,projectId,runs,agents}){
 if(!valid(tenantId)||!valid(projectId)||!Array.isArray(runs)||!Array.isArray(agents))throw Error('Contexte tableau de bord invalide.');
 const counts=Object.fromEntries(states.map(s=>[s,0])),seen=new Set();
 for(const r of runs){
  if(!r||r.tenantId!==tenantId||r.projectId!==projectId||!valid(r.runId)||seen.has(r.runId)||!states.includes(r.state))throw Error('Exécution invalide ou hors périmètre.');
  seen.add(r.runId);counts[r.state]++;
 }
 const agentIds=new Set(),availability=agents.map(a=>{
  if(!a||!valid(a.id)||!valid(a.name)||typeof a.available!=='boolean'||agentIds.has(a.id))throw Error('Agent invalide.');
  agentIds.add(a.id);return {id:a.id,name:a.name,available:a.available};
 });
 return {tenantId,projectId,totalRuns:runs.length,counts,activeRuns:counts.testing+counts.repair+counts.qualification,qualificationRate:runs.length?counts.qualified/runs.length:null,agents:availability};
}


 // Projection of authorized orchestrator statuses; never infer GO from completion.
 export function buildTaskDashboard({tenantId,projectId,tasks}){
  if(!valid(tenantId)||!valid(projectId)||!Array.isArray(tasks))throw Error('Contexte tâches invalide.');
  const seen=new Set(),counts={GO:0,NO_GO:0,UNDETERMINED:0};
  const rows=tasks.map(t=>{
   if(!t||t.tenantId!==tenantId||t.projectId!==projectId||!valid(t.runId)||!valid(t.key)||!['architecte','eclaireur','sentinelle'].includes(t.agent)||!['pending','running','reconcile','completed'].includes(t.state))throw Error('Tâche invalide ou hors périmètre.');
   const id=JSON.stringify([t.runId,t.key]);if(seen.has(id))throw Error('Tâche dupliquée.');seen.add(id);
   const proof=valid(t.receipt)&&/^[a-f0-9]{40}$/.test(t.expectedCommit??'');
   const quality=t.state==='completed'&&proof&&['GO','NO_GO'].includes(t.quality)?t.quality:'UNDETERMINED';
   counts[quality]++;
   return {runId:t.runId,key:t.key,agent:t.agent,state:t.state,quality,expectedCommit:t.expectedCommit??null,receipt:proof?t.receipt:null};
  });
  return {tenantId,projectId,totalTasks:rows.length,counts,tasks:rows};
 }
