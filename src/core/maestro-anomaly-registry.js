import {validTaskScope} from './maestro-task-scope.js';
import {classifyMaestroError} from './maestro-error-policy.js';
export function recordAnomaly(entries,diagnostic,at){
 if(!Array.isArray(entries)||!validTaskScope(diagnostic,{includeAgent:true,maxLength:256})||typeof at!=='string'||!Number.isFinite(Date.parse(at)))throw Error('INVALID_DIAGNOSTIC');
 const {code,category}=classifyMaestroError(diagnostic.code);
 const id=JSON.stringify([diagnostic.tenantId,diagnostic.projectId,diagnostic.agent,code]);
 const event={runId:diagnostic.runId,key:diagnostic.key,at};
 const old=entries.find(x=>x.id===id);
 if(old){
 const reopen=['closed','qualified','qualifying','retesting'].includes(old.status);
 const change=reopen?{status:'open',assignee:'architecte',lifecycle:[...(old.lifecycle??[]),{from:old.status,to:'open',actor:'maestro',action:'recurrence',at,evidence:null}]}:{};
 return entries.map(x=>x===old?{...x,...change,occurrences:x.occurrences+1,lastSeen:at,history:[...x.history,event]}:x);
 }
 return [...entries,{id,tenantId:diagnostic.tenantId,projectId:diagnostic.projectId,agent:diagnostic.agent,code,category,status:'open',assignee:'architecte',occurrences:1,firstSeen:at,lastSeen:at,history:[event]}];
}
