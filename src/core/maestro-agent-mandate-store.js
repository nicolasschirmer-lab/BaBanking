import {openPrivateDatabase,transactionRunner} from './maestro-sqlite-policy.js';
const roles=Object.freeze({architecte:['diagnose','repair'],eclaireur:['retest'],sentinelle:['qualify'],maestro:['close']});
const phases=new Set(['submit','reserve','execute','complete','lookup']);
const valid=v=>typeof v==='string'&&v.trim().length>0&&v.length<=256;
const MAX_TTL=60*60*1000;
function scope(c){
 if(!c||!Object.hasOwn(roles,c.agent)||!roles[c.agent].includes(c.operation)||!['tenantId','projectId','anomalyId'].every(k=>valid(c[k]))||!Number.isSafeInteger(c.expectedVersion)||c.expectedVersion<0||c.idempotencyKey!==JSON.stringify([c.tenantId,c.projectId,c.anomalyId,c.expectedVersion,c.operation]))throw Error('INVALID_MISSION');
 return {agent:c.agent,tenantId:c.tenantId,projectId:c.projectId,anomalyId:c.anomalyId,expectedVersion:c.expectedVersion,operation:c.operation,idempotencyKey:c.idempotencyKey};
}
export function openAgentMandateStore({filename,authorizeAdmin=()=>false,now=Date.now}){
 if(typeof authorizeAdmin!=='function'||typeof now!=='function')throw Error('INVALID_MANDATE_CONFIG');
 const db=openPrivateDatabase(filename),tx=transactionRunner(db);
 db.exec("CREATE TABLE IF NOT EXISTS maestro_agent_mandates(agent TEXT NOT NULL,key TEXT NOT NULL,tenantId TEXT NOT NULL,projectId TEXT NOT NULL,payload TEXT NOT NULL,expiresAt INTEGER NOT NULL,revoked INTEGER NOT NULL,PRIMARY KEY(agent,key)) STRICT; CREATE TABLE IF NOT EXISTS maestro_mandate_audit(seq INTEGER PRIMARY KEY, actor TEXT NOT NULL, operation TEXT NOT NULL, tenantId TEXT NOT NULL, projectId TEXT NOT NULL,payload TEXT NOT NULL,expiresAt INTEGER NOT NULL,at INTEGER NOT NULL) STRICT;");
 const get=db.prepare('SELECT * FROM maestro_agent_mandates WHERE agent=? AND key=?');
 function clock(){const at=now();if(!Number.isSafeInteger(at)||at<0)throw Error('INVALID_CLOCK');return at;}
 function audit(actor,operation,row,at){db.prepare('INSERT INTO maestro_mandate_audit(actor,operation,tenantId,projectId,payload,expiresAt,at) VALUES (?,?,?,?,?,?,?)').run(actor,operation,row.tenantId,row.projectId,row.payload,row.expiresAt,at);}
 function admin(actor,c,action){if(!valid(actor)||authorizeAdmin({actor,action,...c})!==true)throw Error('FORBIDDEN');}
 function issue(actor,claim,expiresAt){
  const c=scope(claim);admin(actor,c,'mandate:issue');
  return tx(()=>{const at=clock();if(!Number.isSafeInteger(expiresAt)||expiresAt<=at||expiresAt-at>MAX_TTL)throw Error('INVALID_EXPIRY');
   const old=get.get(c.agent,c.idempotencyKey);
   if(old){if(old.revoked===1||old.expiresAt<=at||old.expiresAt!==expiresAt)throw Error('MANDATE_ALREADY_ISSUED');return false;}
   const row={...c,payload:JSON.stringify(c),expiresAt};
   db.prepare('INSERT INTO maestro_agent_mandates VALUES (?,?,?,?,?,?,0)').run(c.agent,c.idempotencyKey,c.tenantId,c.projectId,row.payload,expiresAt);
   audit(actor,'issue',row,at);return true;
  });
 }
 function revoke(actor,claim){
  const c=scope(claim);admin(actor,c,'mandate:revoke');
  return tx(()=>{const row=get.get(c.agent,c.idempotencyKey);if(!row||row.revoked===1)return false;const at=clock();db.prepare('UPDATE maestro_agent_mandates SET revoked=1 WHERE agent=? AND key=?').run(c.agent,c.idempotencyKey);audit(actor,'revoke',row,at);return true;});
 }
 function authorize(input){
  try{
   if(!input||typeof input!=='object')return false;
   // HTTP uses operation + claim; executor action + claim; stores/adapter use flat action.
   let phase,claim;
   if(Object.hasOwn(input,'claim')){
    if(Object.hasOwn(input,'action')===Object.hasOwn(input,'operation'))return false;
    phase=input.action??input.operation;claim=input.claim;if(claim?.action!=='claimed')return false;
   }else{phase=input.action;claim=input;}
   if(!phases.has(phase))return false;
   const c=scope(claim),row=get.get(c.agent,c.idempotencyKey);
   return !!row&&row.revoked===0&&row.expiresAt>clock()&&row.payload===JSON.stringify(c);
  }catch{return false;}
 }
 function history(actor,{tenantId,projectId},{after=0,limit=100}={}){
  if(!valid(tenantId)||!valid(projectId)||!Number.isSafeInteger(after)||after<0||!Number.isSafeInteger(limit)||limit<1||limit>500)throw Error('INVALID_SCOPE');
  admin(actor,{tenantId,projectId},'mandate:audit');
  return db.prepare('SELECT seq,actor,operation,payload,expiresAt,at FROM maestro_mandate_audit WHERE tenantId=? AND projectId=? AND seq>? ORDER BY seq LIMIT ?').all(tenantId,projectId,after,limit).map(r=>({seq:r.seq,actor:r.actor,operation:r.operation,claim:JSON.parse(r.payload),expiresAt:r.expiresAt,at:r.at}));
 }
 return Object.freeze({issue,revoke,authorize,history,close:()=>db.close()});
}
