// MAE-009 — synchronous in-memory budget ledger, integer cents.
import {isNonEmptyString as valid,isNonNegativeSafeInteger as money} from './validation-primitives.js';
export function createBudget({tenantId,periodId,limitCents}){
 if(!valid(tenantId)||!valid(periodId)||!money(limitCents))throw Error('Budget invalide.');
 const reservations=new Map();let spent=0,reserved=0;
 function snapshot(){return {tenantId,periodId,limitCents,spentCents:spent,reservedCents:reserved,availableCents:Math.max(0,limitCents-spent-reserved),overrun:spent>limitCents};}
 function scope(t,p,id){if(t!==tenantId||p!==periodId||!valid(id))throw Error('Périmètre budget invalide.');}
 function reserve({tenantId:t,periodId:p,id,estimateCents}){
  scope(t,p,id);if(!money(estimateCents)||estimateCents===0||reservations.has(id))throw Error('Réservation invalide.');
  if(estimateCents>snapshot().availableCents)return {allowed:false,reason:'BUDGET_EXCEEDED'};
  reservations.set(id,{estimateCents,state:'reserved'});reserved+=estimateCents;return {allowed:true};
 }
 function settle({tenantId:t,periodId:p,id,actualCents}){
  scope(t,p,id);const r=reservations.get(id);if(!r||r.state!=='reserved'||!money(actualCents)||!Number.isSafeInteger(spent+actualCents))throw Error('Règlement invalide.');
  reserved-=r.estimateCents;spent+=actualCents;r.state='settled';return {...snapshot(),estimateExceeded:actualCents>r.estimateCents};
 }
 function cancel({tenantId:t,periodId:p,id,confirmedNoCharge}){
  scope(t,p,id);const r=reservations.get(id);if(!r||r.state!=='reserved'||confirmedNoCharge!==true)throw Error('Annulation non autorisée.');
  reserved-=r.estimateCents;r.state='cancelled';return snapshot();
 }
 return Object.freeze({snapshot,reserve,settle,cancel});
}

