// MAE-016 — pure, fail-closed rollback planning. No remote execution.
const valid=v=>typeof v==='string'&&v.trim().length>0&&v.length<=256;
const block=(reason,installationId)=>({state:'blocked',reason,targets:[],...(installationId?{installationId}:{})});
export function planRollback({tenantId,releaseId,incidentId,nowMs,haltConfirmed,deployments,restorations=[]}={}){
 if(![tenantId,releaseId,incidentId].every(valid)||!Number.isSafeInteger(nowMs)||nowMs<0||!Array.isArray(deployments)||!deployments.length||!Array.isArray(restorations))throw Error('Contexte de restauration invalide.');
 if(haltConfirmed!==true)return block('ROLLOUT_NOT_HALTED');
 const ids=new Set(),attempts=new Set();
 for(const d of deployments){
  if(!d||d.tenantId!==tenantId||d.releaseId!==releaseId||![d.installationId,d.attemptId,d.beforeVersion,d.targetVersion].every(valid)||d.beforeVersion===d.targetVersion||ids.has(d.installationId)||attempts.has(d.attemptId)||!['passed','failed','pending'].includes(d.status))throw Error('Déploiement invalide, dupliqué ou hors périmètre.');
  ids.add(d.installationId);attempts.add(d.attemptId);
 }
 // Input order is the trusted chronology of actual attempts, not the rollout plan.
 const reverse=[...deployments].reverse();
 if(restorations.length>reverse.length)throw Error('Résultats surnuméraires.');
 for(let n=0;n<restorations.length;n++){
  const r=restorations[n],d=reverse[n];
  if(!r||r.tenantId!==tenantId||r.releaseId!==releaseId||r.incidentId!==incidentId||r.installationId!==d.installationId||r.attemptId!==d.attemptId||r.backupId!==d.backup?.id||!valid(r.backupId)||!['pending','failed','verified'].includes(r.status))throw Error('Résultat de restauration invalide ou hors séquence.');
  if(r.status!=='verified'&&n!==restorations.length-1)throw Error('Restauration suivante prématurée.');
  if(!valid(r.evidenceRef))return block('RESTORATION_EVIDENCE_MISSING',d.installationId);
  if(r.status==='verified'&&(r.restoredVersion!==d.beforeVersion||r.healthVerified!==true||r.integrityVerified!==true))return block('RESTORATION_NOT_VERIFIED',d.installationId);
 }
 const last=restorations.at(-1);
 if(last?.status==='failed')return block('RESTORATION_FAILED',last.installationId);
 if(last?.status==='pending')return {state:'waiting',targets:[],installationId:last.installationId};
 // Unknown or in-flight deployments block further planning until reconciled.
 for(const d of reverse.slice(restorations.length)){
  if(d.status==='pending'||d.observationVerified!==true||!valid(d.observationRef)||![d.beforeVersion,d.targetVersion].includes(d.currentVersion))return block('DEPLOYMENT_STATE_UNCERTAIN',d.installationId);
 }
 const d=reverse[restorations.length];
 if(!d)return {state:'complete',targets:[],restoredCount:restorations.length};
 const b=d.backup,a=d.approval;
 if(!b||b.tenantId!==tenantId||b.installationId!==d.installationId||b.attemptId!==d.attemptId||b.version!==d.beforeVersion||!valid(b.id)||!valid(b.evidenceRef)||b.verified!==true||b.recoveryTested!==true)return block('BACKUP_NOT_VERIFIED',d.installationId);
 if(!a||a.tenantId!==tenantId||a.installationId!==d.installationId||a.incidentId!==incidentId||a.releaseId!==releaseId||a.backupId!==b.id||a.authorized!==true||a.revoked!==false||!Number.isSafeInteger(a.expiresAt)||nowMs>=a.expiresAt||!valid(a.evidenceRef)||!valid(a.approverId)||!valid(a.qualifierId)||!valid(a.operatorId)||new Set([a.approverId,a.qualifierId,a.operatorId]).size!==3||a.independentlyQualified!==true)return block('ROLLBACK_NOT_AUTHORIZED',d.installationId);
 // Only a recommendation. Before execution, revalidate all evidence, backup,
 // fresh installation state, permissions, revocation and cost on the server.
 return {state:'ready_for_review',targets:[{installationId:d.installationId,attemptId:d.attemptId,restoreVersion:d.beforeVersion,backupId:b.id}],remaining:reverse.length-restorations.length};
}
