// MAE-015 — pure rollout planning, never executes remote commands.
import {isNonEmptyString as valid} from './validation-primitives.js';
export function planRollout({tenantId,release,installations,pilotId,results=[]}){
 if(!valid(tenantId)||!valid(pilotId)||!Array.isArray(installations)||!Array.isArray(results)||!valid(release?.id)||!valid(release.version)||!Array.isArray(release.fromVersions)||!Array.isArray(release.platforms))throw Error('Plan invalide.');
 const stop=reason=>({state:'blocked',reason,targets:[]});
 if(release.signatureVerified!==true||release.qualified!==true)return stop('RELEASE_NOT_VERIFIED');
 const ids=new Set();
 for(const i of installations){if(!i||i.tenantId!==tenantId||!valid(i.id)||ids.has(i.id))throw Error('Installation invalide ou hors périmètre.');ids.add(i.id);}
 const fromVersions=new Set(release.fromVersions),platforms=new Set(release.platforms);
 const eligible=installations.filter(i=>i.authorized===true&&i.recoveryVerified===true&&i.version!==release.version&&fromVersions.has(i.version)&&platforms.has(i.platform));
 const eligibleIds=new Set(eligible.map(i=>i.id));
 if(!eligibleIds.has(pilotId))return stop('PILOT_NOT_ELIGIBLE');
 const seen=new Set();
 for(const r of results){if(!r||r.tenantId!==tenantId||r.releaseId!==release.id||!eligibleIds.has(r.installationId)||seen.has(r.installationId)||!['passed','failed','pending'].includes(r.status))throw Error('Résultat invalide.');seen.add(r.installationId);}
 if(results.some(r=>r.status==='failed'))return stop('ROLLOUT_FAILED');
 const pilot=results.find(r=>r.installationId===pilotId);
 if(!pilot){if(results.length)throw Error('Pilote obligatoire.');return {state:'pilot',targets:[pilotId]};}
 if(pilot.status!=='passed'){if(results.length>1)throw Error('Pilote non qualifié.');return {state:'waiting',targets:[]};}
 if(results.some(r=>r.status==='pending'))return {state:'waiting',targets:[]};
 const next=eligible.find(i=>!seen.has(i.id));
 return next?{state:'progressive',targets:[next.id]}:{state:'complete',targets:[]};
}

