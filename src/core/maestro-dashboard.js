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

