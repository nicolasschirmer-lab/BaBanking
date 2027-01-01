import {createPrivateKey,createPublicKey,sign,verify} from 'node:crypto';
const agents=['architecte','eclaireur','sentinelle','maestro'];
const fields=['agent','tenantId','projectId','anomalyId','expectedVersion','operation','idempotencyKey','actor','receipt','outcome','at'];
function payload(e){
 if(!e||!agents.includes(e.agent)||!Number.isSafeInteger(e.expectedVersion)||e.expectedVersion<0||fields.filter(k=>k!=='expectedVersion').some(k=>typeof e[k]!=='string'||!e[k].trim()||e[k].length>8192)||!['success','failure'].includes(e.outcome)||!Number.isFinite(Date.parse(e.at))||e.idempotencyKey!==JSON.stringify([e.tenantId,e.projectId,e.anomalyId,e.expectedVersion,e.operation]))throw Error('INVALID_EVIDENCE');
 return Buffer.from(JSON.stringify(['maestro-evidence-v1',...fields.map(k=>e[k])]),'utf8');
}
export function createEvidenceSigner({agent,privateKey}){
 if(!agents.includes(agent))throw Error('INVALID_AGENT');
 const key=createPrivateKey(privateKey);if(key.asymmetricKeyType!=='ed25519')throw Error('INVALID_KEY');
 return e=>{if(e.agent!==agent)throw Error('INVALID_AGENT');return sign(null,payload(e),key).toString('base64url');};
}
export function createEvidenceVerifier({publicKeys}){
 if(!publicKeys||typeof publicKeys!=='object')throw Error('INVALID_KEYS');
 const keys=new Map(),fingerprints=new Set();
 for(const [agent,value] of Object.entries(publicKeys)){
 if(!agents.includes(agent))throw Error('INVALID_AGENT');
 const key=createPublicKey(value);if(key.asymmetricKeyType!=='ed25519')throw Error('INVALID_KEY');
 const fingerprint=key.export({type:'spki',format:'der'}).toString('base64');if(fingerprints.has(fingerprint))throw Error('SHARED_AGENT_KEY');fingerprints.add(fingerprint);keys.set(agent,key);
 }
 return e=>{try{const key=keys.get(e?.agent);if(!key||typeof e.signature!=='string'||!/^[A-Za-z0-9_-]{86}$/.test(e.signature))return false;const sig=Buffer.from(e.signature,'base64url');return sig.length===64&&sig.toString('base64url')===e.signature&&verify(null,payload(e),key,sig);}catch{return false;}};
}
