// MAE-012 — local durable journal prototype; single writer only.
import {openSync,closeSync,writeFileSync,fsyncSync,readFileSync} from 'node:fs';
const valid=v=>typeof v==='string'&&v.trim().length>0&&v.length<=256;
export function openHistory({file,tenantId,projectId}){
 if(!valid(file)||!valid(tenantId)||!valid(projectId))throw Error('Contexte invalide.');
 const fd=openSync(file,'a+',0o600);let closed=false,failed=false;
 const entries=[],ids=new Set();
 function validate(e){if(!e||e.tenantId!==tenantId||e.projectId!==projectId||!['eventId','runId','actorId','action','evidenceRef','timestamp'].every(k=>valid(e[k]))||!Number.isFinite(Date.parse(e.timestamp))||!['success','failure','blocked','pending'].includes(e.outcome)||ids.has(e.eventId))throw Error('Historique invalide.');}
 function record(e){entries.push(e);ids.add(e.eventId);}
 try{const raw=readFileSync(file,'utf8');if(raw&&!raw.endsWith('\n'))throw Error('Journal incomplet.');for(const line of raw.split('\n').slice(0,-1)){const e=JSON.parse(line);validate(e);if(e.sequence!==entries.length+1)throw Error('Séquence invalide.');record(e);}}catch(e){closeSync(fd);throw e;}
 function ensure(){if(closed||failed)throw Error('Journal indisponible.');}
 return Object.freeze({append(input){ensure();validate(input);const {eventId,runId,actorId,action,evidenceRef,timestamp,outcome}=input;const e={tenantId,projectId,eventId,runId,actorId,action,evidenceRef,timestamp,outcome,sequence:entries.length+1};try{writeFileSync(fd,JSON.stringify(e)+'\n');fsyncSync(fd);}catch(err){failed=true;throw err;}record(e);return structuredClone(e);},list(){ensure();return structuredClone(entries);},close(){if(!closed){closeSync(fd);closed=true;}}});
}
