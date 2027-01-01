// MAE-003 — versioned JSON envelope, no transport.
import {isNonEmptyString as nonempty} from './validation-primitives.js';
const fields=['version','messageId','projectId','runId','correlationId','sender','recipient','type','payload'];
const routes={start:['maestro','eclaireur'],test_result:['eclaireur','maestro'],repair_request:['maestro','architecte'],repair_result:['architecte','maestro'],qualification_request:['maestro','sentinelle'],qualification_result:['sentinelle','maestro']};
function jsonValue(v,depth=0){if(depth>32)return false;if(v===null||typeof v==='string'||typeof v==='boolean'||(typeof v==='number'&&Number.isFinite(v)))return true;if(Array.isArray(v))return v.every(x=>jsonValue(x,depth+1));return typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype&&Object.values(v).every(x=>jsonValue(x,depth+1));}
export function validateMessage(m,{projectId,runId,registry}){
 if(!m||typeof m!=='object'||Array.isArray(m)||Object.keys(m).length!==fields.length||!fields.every(k=>Object.hasOwn(m,k))||m.version!==1)throw Error('Enveloppe invalide.');
 if(!fields.filter(k=>k!=='version'&&k!=='payload').every(k=>nonempty(m[k]))||!nonempty(projectId)||!nonempty(runId)||m.projectId!==projectId||m.runId!==runId)throw Error('Contexte invalide.');
 const route=Object.hasOwn(routes,m.type)?routes[m.type]:null;
 if(!route||route[0]!==m.sender||route[1]!==m.recipient||!registry?.get(m.sender)?.available||!registry?.get(m.recipient)?.available)throw Error('Routage non autorisé.');
 if(!m.payload||Array.isArray(m.payload)||typeof m.payload!=='object'||!jsonValue(m.payload)||JSON.stringify(m.payload).length>65536)throw Error('Charge utile invalide.');
 return structuredClone(m);
}
export function createInbox(context){const seen=new Set();return Object.freeze({accept(message){const m=validateMessage(message,context);if(seen.has(m.messageId))throw Error('Message déjà reçu.');seen.add(m.messageId);return m;}});}

