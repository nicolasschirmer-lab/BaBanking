// MAE-018 — local commercial entitlements and quotas. No payment or execution.
import {authorize} from './maestro-permissions.js';
import {isNonNegativeSafeInteger as nat} from './validation-primitives.js';
const id=v=>typeof v==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,95}$/.test(v);
const pos=v=>nat(v)&&v>0;
const actions=new Set(['read','diagnose','test','configure','propose_fix','qualify','deploy','migrate']);
const statuses=new Set(['active','suspended','revoked']);
const denied=reason=>({allowed:false,reason});
const distinct=(a,p,max)=>Array.isArray(a)&&a.length<=max&&a.every(p)&&new Set(a).size===a.length;
const exact=(v,keys)=>!!v&&Object.getPrototypeOf(v)===Object.prototype&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const licenseKeys=['tenantId','productId','licenseId','planId','revision','status','validFrom','validUntil','period','features'];
const featureKeys=['featureId','projectIds','actions','quotaUnits'];
function validateLicense(input,tenantId){
 if(!exact(input,licenseKeys)||input.tenantId!==tenantId||![input.productId,input.licenseId,input.planId].every(id)||!pos(input.revision)||!statuses.has(input.status)||!nat(input.validFrom)||!nat(input.validUntil)||input.validFrom>=input.validUntil)throw Error('Licence invalide ou hors périmètre.');
 const p=input.period;
 if(!exact(p,['periodId','start','end'])||!id(p.periodId)||!nat(p.start)||!nat(p.end)||p.start>=p.end||p.start>=input.validUntil||p.end<=input.validFrom)throw Error('Période de quota invalide.');
 if(!Array.isArray(input.features)||input.features.length>128)throw Error('Catalogue invalide.');
 const seen=new Set();
 for(const f of input.features){
  if(!exact(f,featureKeys)||!id(f.featureId)||seen.has(f.featureId)||!distinct(f.projectIds,id,256)||!f.projectIds.length||!distinct(f.actions,a=>actions.has(a),actions.size)||!f.actions.length||!(f.quotaUnits===null||nat(f.quotaUnits)))throw Error('Droit produit invalide.');
  seen.add(f.featureId);
 }
 return structuredClone(input);
}
export function createLicenseLedger({tenantId,clock=Date.now,maxOperations=100000}={}){
 if(!id(tenantId)||typeof clock!=='function'||!pos(maxOperations)||maxOperations>1000000)throw Error('Configuration de licences invalide.');
 const products=new Map(),licenseIds=new Set(),operations=new Set();
 let lastNow=-1;
 function now(){
  const t=clock();
  if(!nat(t)||t<lastNow)throw Error('Horloge invalide ou régressive.');
  lastNow=t;return t;
 }
 function install(input){
  const next=validateLicense(input,tenantId),t=now(),old=products.get(next.productId);
  let usage=new Map(),periodIds=new Set([next.period.periodId]);
  if(!old){
   if(next.revision!==1||licenseIds.has(next.licenseId)||products.size>=256)throw Error('Nouvelle licence invalide.');
  }else{
   const prev=old.license;
   if(prev.status==='revoked'||next.licenseId!==prev.licenseId||next.revision!==prev.revision+1)throw Error('Révision invalide ou licence révoquée.');
   periodIds=old.periodIds;
   if(next.period.periodId===prev.period.periodId){
    if(next.period.start!==prev.period.start||next.period.end!==prev.period.end)throw Error('Bornes de période immuables.');
    usage=old.usage; // Retain usage even if a feature is removed then reinstated.
   }else{
    if(t<prev.period.end||next.period.start<prev.period.end||periodIds.has(next.period.periodId)||periodIds.size>=1024)throw Error('Renouvellement de période invalide.');
    periodIds=new Set(periodIds);periodIds.add(next.period.periodId);
   }
  }
  products.set(next.productId,{license:next,usage,periodIds});
  licenseIds.add(next.licenseId);
  return {productId:next.productId,licenseId:next.licenseId,revision:next.revision};
 }
 function lifecycle(license,t){
  if(license.status==='revoked')return 'LICENSE_REVOKED';
  if(license.status==='suspended')return 'LICENSE_SUSPENDED';
  if(t<license.validFrom)return 'LICENSE_NOT_STARTED';
  if(t>=license.validUntil)return 'LICENSE_EXPIRED';
  if(t<license.period.start||t>=license.period.end)return 'QUOTA_PERIOD_INACTIVE';
  return 'ACTIVE';
 }
 function commercial(request,t){
  if(!request||request.tenantId!==tenantId||![request.productId,request.projectId,request.featureId].every(id)||!actions.has(request.action)||!pos(request.units))return denied('INVALID_OR_OUT_OF_SCOPE');
  const record=products.get(request.productId);
  if(!record)return denied('NO_LICENSE');
  const {license,usage}=record,state=lifecycle(license,t);
  if(state!=='ACTIVE')return denied(state);
  const feature=license.features.find(f=>f.featureId===request.featureId);
  if(!feature||!feature.projectIds.includes(request.projectId)||!feature.actions.includes(request.action))return denied('NOT_ENTITLED');
  const used=usage.get(feature.featureId)??0;
  if(!Number.isSafeInteger(used+request.units)||(feature.quotaUnits!==null&&request.units>feature.quotaUnits-used))return denied('QUOTA_EXCEEDED');
  return {allowed:true,reason:'ENTITLED',licenseId:license.licenseId,revision:license.revision,periodId:license.period.periodId,usedUnits:used,remainingUnits:feature.quotaUnits===null?null:feature.quotaUnits-used};
 }
 function check(request){return commercial(request,now());}
 // Only records admission units. Never executes, charges or extends a technical grant.
 function authorizeAndConsume({grant,request}={}){
  const t=now();
  if(!request||!id(request.operationId)||!id(request.subjectId))return denied('INVALID_OPERATION');
  if(operations.has(request.operationId))return denied('OPERATION_REPLAY');
  if(operations.size>=maxOperations)return denied('LEDGER_CAPACITY_REACHED');
  const entitlement=commercial(request,t);
  if(!entitlement.allowed)return entitlement;
  const technical=authorize({grant,request,nowMs:t});
  if(!technical.allowed)return denied('TECHNICAL_'+technical.reason);
  const r=products.get(request.productId),used=entitlement.usedUnits+request.units;
  r.usage.set(request.featureId,used);operations.add(request.operationId);
  return {...entitlement,reason:'ADMITTED',usedUnits:used,remainingUnits:entitlement.remainingUnits===null?null:entitlement.remainingUnits-request.units,risk:technical.risk};
 }
 function snapshot(scope){
  if(!exact(scope,['tenantId','productId'])||scope.tenantId!==tenantId||!id(scope.productId))throw Error('Consultation hors périmètre.');
  const t=now(),record=products.get(scope.productId);
  if(!record)return null;
  const {license,usage}=record;
  return {schemaVersion:1,tenantId,productId:license.productId,licenseId:license.licenseId,planId:license.planId,revision:license.revision,state:lifecycle(license,t),status:license.status,validFrom:license.validFrom,validUntil:license.validUntil,period:{...license.period},features:license.features.map(f=>{const usedUnits=usage.get(f.featureId)??0;return {...structuredClone(f),usedUnits,remainingUnits:f.quotaUnits===null?null:Math.max(0,f.quotaUnits-usedUnits)};})};
 }
 return Object.freeze({install,check,authorizeAndConsume,snapshot});
}
