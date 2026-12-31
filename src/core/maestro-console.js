// MAE-013 — read-only central console projection; trusted server inputs.
import {isNonEmptyString as valid,isNonNegativeSafeInteger as count} from './validation-primitives.js';
export function buildConsole({principal,grants,clients,nowMs}){
 if(!valid(principal?.subjectId)||principal.central!==true||!Array.isArray(grants)||!Array.isArray(clients)||!count(nowMs))throw Error('Console non autorisée.');
 const allowed=new Set(grants.filter(g=>g&&g.subjectId===principal.subjectId&&g.permission==='technical_summary'&&g.revoked===false&&count(g.expiresAt)&&g.expiresAt>nowMs&&valid(g.tenantId)).map(g=>g.tenantId));
 const seen=new Set(),rows=[];
 for(const c of clients){
  if(!c||!valid(c.tenantId))throw Error('Client invalide.');
  if(!allowed.has(c.tenantId))continue;
  if(seen.has(c.tenantId)||!valid(c.label)||!['online','offline','unknown'].includes(c.status)||![c.installations,c.blockedRuns,c.spentCents,c.limitCents].every(count))throw Error('Synthèse invalide.');
  seen.add(c.tenantId);
  rows.push({tenantId:c.tenantId,label:c.label,status:c.status,installations:c.installations,blockedRuns:c.blockedRuns,spentCents:c.spentCents,limitCents:c.limitCents,attention:c.status!=='online'||c.blockedRuns>0||c.spentCents>=c.limitCents});
 }
 return {clients:rows,visibleClients:rows.length,attentionClients:rows.filter(r=>r.attention).length};
}

