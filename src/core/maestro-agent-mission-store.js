import {openPrivateDatabase,transactionRunner} from './maestro-sqlite-policy.js';
const operations={architecte:['diagnose','repair'],eclaireur:['retest'],sentinelle:['qualify'],maestro:['close']};
export function openAgentMissionStore({filename,agent,authorize=()=>false,authorizeRecovery=()=>false}){
 if(!Object.hasOwn(operations,agent)||typeof authorize!=='function'||typeof authorizeRecovery!=='function')throw Error('INVALID_AGENT');
 const db=openPrivateDatabase(filename),tx=transactionRunner(db);
 db.exec("CREATE TABLE IF NOT EXISTS maestro_agent_missions(agent TEXT NOT NULL,key TEXT NOT NULL,state TEXT NOT NULL,claim TEXT NOT NULL,evidence TEXT,PRIMARY KEY(agent,key)) STRICT");
 db.exec("CREATE INDEX IF NOT EXISTS maestro_agent_recovery_scope ON maestro_agent_missions(agent,json_extract(claim,'$.tenantId'),json_extract(claim,'$.projectId')) WHERE state IN ('reserved','running')");
 const read=db.prepare('SELECT state,claim,evidence FROM maestro_agent_missions WHERE agent=? AND key=?');
 function guard(c,action){
 if(!c||c.agent!==agent||c.action!=='claimed'||!operations[agent].includes(c.operation)||!['tenantId','projectId','anomalyId'].every(k=>typeof c[k]==='string'&&c[k].trim()&&c[k].length<=256)||!Number.isSafeInteger(c.expectedVersion)||c.expectedVersion<0||c.idempotencyKey!==JSON.stringify([c.tenantId,c.projectId,c.anomalyId,c.expectedVersion,c.operation]))throw Error('INVALID_MISSION');
 const clean=Object.freeze({action:'claimed',agent,tenantId:c.tenantId,projectId:c.projectId,anomalyId:c.anomalyId,expectedVersion:c.expectedVersion,operation:c.operation,idempotencyKey:c.idempotencyKey});
 if(authorize({...clean,action})!==true)throw Error('FORBIDDEN');return clean;
 }
 function reserve(c){c=guard(c,'reserve');return tx(()=>{const result=db.prepare("INSERT INTO maestro_agent_missions(agent,key,state,claim) VALUES(?,?,'reserved',?) ON CONFLICT DO NOTHING").run(agent,c.idempotencyKey,JSON.stringify(c));return {created:result.changes===1,state:read.get(agent,c.idempotencyKey).state};});}
 function claim(c){c=guard(c,'execute');return tx(()=>db.prepare("UPDATE maestro_agent_missions SET state='running' WHERE agent=? AND key=? AND state='reserved'").run(agent,c.idempotencyKey).changes===1);}
 function complete(c,evidence){c=guard(c,'complete');if(!evidence||!['agent','tenantId','projectId','anomalyId','expectedVersion','operation','idempotencyKey'].every(k=>evidence[k]===c[k])||!['success','failure'].includes(evidence.outcome)||typeof evidence.actor!=='string'||!evidence.actor.trim()||typeof evidence.receipt!=='string'||!evidence.receipt.trim()||!Number.isFinite(Date.parse(evidence.at)))throw Error('INVALID_EVIDENCE');const payload=JSON.stringify(evidence);if(Buffer.byteLength(payload)>65536)throw Error('EVIDENCE_TOO_LARGE');return tx(()=>db.prepare("UPDATE maestro_agent_missions SET state='completed',evidence=? WHERE agent=? AND key=? AND state='running'").run(payload,agent,c.idempotencyKey).changes===1);}
 function lookup(c){c=guard(c,'lookup');const row=read.get(agent,c.idempotencyKey);return row?{state:row.state,evidence:row.evidence?JSON.parse(row.evidence):null}:null;}
 function recoveryPage(scope,{after=0,limit=32}={}){
  if(!scope||!['tenantId','projectId'].every(k=>typeof scope[k]==='string'&&scope[k].trim()&&scope[k].length<=256)||!Number.isSafeInteger(after)||after<0||!Number.isSafeInteger(limit)||limit<1||limit>256)throw Error('INVALID_RECOVERY_SCOPE');
  const requested={agent,tenantId:scope.tenantId,projectId:scope.projectId,action:'recovery:list'};
  if(authorizeRecovery(requested)!==true)throw Error('FORBIDDEN');
  const rows=db.prepare("SELECT rowid AS cursor,state,claim FROM maestro_agent_missions WHERE agent=? AND json_extract(claim,'$.tenantId')=? AND json_extract(claim,'$.projectId')=? AND state IN ('reserved','running') AND rowid>? ORDER BY rowid LIMIT ?").all(agent,scope.tenantId,scope.projectId,after,limit+1);
  const scanned=rows.slice(0,limit),entries=[];let denied=0;
  for(const row of scanned){
   const c=JSON.parse(row.claim);
   try{const clean=guard(c,'lookup');if(row.state==='reserved')guard(clean,'execute');
    entries.push(Object.freeze({claim:clean,disposition:row.state==='reserved'?'resume_reserved':'reconcile_running'}));
   }catch(e){if(e?.message!=='FORBIDDEN')throw e;denied++;}
  }
  if(authorizeRecovery(requested)!==true)throw Error('FORBIDDEN');
  return Object.freeze({entries:Object.freeze(entries),denied,nextCursor:scanned.at(-1)?.cursor??after,hasMore:rows.length>limit});
 }
 return Object.freeze({reserve,claim,complete,lookup,recoveryPage,close:()=>db.close()});
}
