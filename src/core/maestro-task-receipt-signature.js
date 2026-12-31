import {createPrivateKey,createPublicKey,sign,verify} from 'node:crypto';
const fields=['tenantId','projectId','runId','taskKey','subjectId','role','phase'];
const roles={repair:'architecte',replay:'eclaireur',qualification:'sentinelle'};
const profile='task-ed25519-v1';
// Deterministic JSON subset; reject non-JSON values and ambiguous numeric values.
function canonical(v,depth=0,budget={nodes:0,chars:0}){
 if(++budget.nodes>16384||depth>32)throw Error('INVALID_RECEIPT');
 if(typeof v==='string'){budget.chars+=v.length;if(budget.chars>262144)throw Error('INVALID_RECEIPT');return JSON.stringify(v);}
 if(v===null||typeof v==='boolean')return JSON.stringify(v);
 if(typeof v==='number'&&Number.isSafeInteger(v)&&!Object.is(v,-0))return JSON.stringify(v);
 if(Array.isArray(v)){if(Object.getPrototypeOf(v)!==Array.prototype||v.length>16384||Reflect.ownKeys(v).length!==v.length+1)throw Error('INVALID_RECEIPT');const parts=[];for(let i=0;i<v.length;i++){const d=Object.getOwnPropertyDescriptor(v,String(i));if(!d?.enumerable||!Object.hasOwn(d,'value'))throw Error('INVALID_RECEIPT');parts.push(canonical(d.value,depth+1,budget));}return '['+parts.join(',')+']';}
 if(v&&Object.getPrototypeOf(v)===Object.prototype&&Reflect.ownKeys(v).every(k=>typeof k==='string'&&Object.getOwnPropertyDescriptor(v,k)?.enumerable&&Object.hasOwn(Object.getOwnPropertyDescriptor(v,k),'value')))return '{'+Object.keys(v).sort().map(k=>canonical(k,depth+1,budget)+':'+canonical(v[k],depth+1,budget)).join(',')+'}';
 throw Error('INVALID_RECEIPT');
}
function plainEnvelope(r,allowed){
 if(!r||Object.getPrototypeOf(r)!==Object.prototype)throw Error('INVALID_RECEIPT');
 const keys=Reflect.ownKeys(r);
 if(keys.length>allowed.length||keys.some(k=>!allowed.includes(k)))throw Error('INVALID_RECEIPT');
 for(const k of keys){const d=Object.getOwnPropertyDescriptor(r,k);if(!d?.enumerable||!Object.hasOwn(d,'value'))throw Error('INVALID_RECEIPT');}
 return r;
}
const envelopeFields=[...fields,'profile','result','signature'];
function payload(r){
 plainEnvelope(r,envelopeFields);
 const result=r.result;
 if(!result||Object.getPrototypeOf(result)!==Object.prototype)throw Error('INVALID_RECEIPT');
 const task=Object.getOwnPropertyDescriptor(result,'taskKey');
 if(!task?.enumerable||!Object.hasOwn(task,'value')||task.value!==r.taskKey)throw Error('INVALID_RECEIPT');
 if(!r||r.profile!==profile||!fields.every(k=>typeof r[k]==='string'&&r[k].length>0&&r[k].length<=512)||roles[r.phase]!==r.role||Object.keys(r).some(k=>![...fields,'profile','result','signature'].includes(k)))throw Error('INVALID_RECEIPT');
 const bytes=Buffer.from(canonical([profile,...fields.map(k=>r[k]),r.result]));
 if(bytes.length>262144)throw Error('INVALID_RECEIPT');return bytes;
}
export function createTaskReceiptSigner({role,privateKey}){
 const key=createPrivateKey(privateKey);if(!Object.values(roles).includes(role)||key.asymmetricKeyType!=='ed25519')throw Error('INVALID_KEY');
 return r=>{plainEnvelope(r,envelopeFields);if(r.role!==role)throw Error('INVALID_ROLE');const receipt={...r,profile};return {...receipt,signature:sign(null,payload(receipt),key).toString('base64url')};};
}
export function createTaskReceiptVerifier({publicKeys}){
 const keys=new Map(),seen=new Set();
 for(const [role,pem] of Object.entries(publicKeys)){const key=createPublicKey(pem);const fingerprint=key.export({type:'spki',format:'der'}).toString('base64');if(!Object.values(roles).includes(role)||key.asymmetricKeyType!=='ed25519'||seen.has(fingerprint))throw Error('INVALID_KEY');seen.add(fingerprint);keys.set(role,key);}
 return (r,s)=>{try{plainEnvelope(r,envelopeFields);if(!s||!fields.every(k=>r[k]===s[k])||typeof r.signature!=='string'||!/^[A-Za-z0-9_-]{86}$/.test(r.signature))return false;const sig=Buffer.from(r.signature,'base64url');return sig.length===64&&sig.toString('base64url')===r.signature&&keys.has(r.role)&&verify(null,payload(r),keys.get(r.role),sig);}catch{return false;}};
}
