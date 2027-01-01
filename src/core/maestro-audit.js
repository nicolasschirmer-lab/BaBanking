// MAE-005 — scoped append-only in-memory audit journal.
const valid=v=>typeof v==='string'&&v.trim().length>0&&v.length<=256;
const origins=new Set(['central','delegated','agent']);
const outcomes=new Set(['success','failure','blocked','pending']);
export function createAuditJournal({tenantId,projectId,clock=()=>new Date().toISOString()}){
 if(!valid(tenantId)||!valid(projectId)||typeof clock!=='function')throw Error('Contexte audit invalide.');
 const entries=[],ids=new Set();
 function append({eventId,tenantId:tenant,projectId:project,runId,actorId,origin,action,outcome,evidenceRef}){
 if(tenant!==tenantId||project!==projectId||![eventId,runId,actorId,action,evidenceRef].every(valid)||!origins.has(origin)||!outcomes.has(outcome)||ids.has(eventId))throw Error('Événement audit invalide ou dupliqué.');
 const timestamp=clock();if(typeof timestamp!=='string'||!Number.isFinite(Date.parse(timestamp)))throw Error('Horodatage invalide.');
 const entry={sequence:entries.length+1,eventId,tenantId,projectId,runId,actorId,origin,action,outcome,evidenceRef,timestamp};
 entries.push(entry);ids.add(eventId);return structuredClone(entry);
 }
 function list({runId}={}){if(runId!==undefined&&!valid(runId))throw Error('Filtre invalide.');return structuredClone(entries.filter(e=>runId===undefined||e.runId===runId));}
 return Object.freeze({append,list});
}
