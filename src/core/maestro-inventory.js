// MAE-014 — tenant-scoped inventory, trusted inputs, in-memory.
import {isNonNegativeSafeInteger as time} from './validation-primitives.js';
const valid=v=>typeof v==='string'&&v.trim().length>0&&v.length<=256;
export function createInventory({tenantId}){
 if(!valid(tenantId))throw Error('Tenant invalide.');
 const records=new Map();
 function report({tenantId:t,installationId,version,platform,reportedAt}){
  if(t!==tenantId||![installationId,version,platform].every(valid)||!time(reportedAt))throw Error('Inventaire invalide.');
  const previous=records.get(installationId);
  if(previous&&reportedAt<=previous.reportedAt)throw Error('Rapport ancien ou dupliqué.');
  const entry={tenantId,installationId,version,platform,reportedAt};records.set(installationId,entry);return {...entry};
 }
 function list({tenantId:t,nowMs,staleAfterMs,targetVersion}){
  if(t!==tenantId||!time(nowMs)||!time(staleAfterMs)||staleAfterMs===0||!valid(targetVersion))throw Error('Consultation invalide.');
  return [...records.values()].map(r=>({...r,status:r.reportedAt>nowMs?'unknown':nowMs-r.reportedAt>=staleAfterMs?'stale':'recent',versionStatus:r.version===targetVersion?'target':'different'}));
 }
 return Object.freeze({report,list});
}

