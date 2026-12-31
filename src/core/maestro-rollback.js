// MAE-016: pure preflight, trusted server inputs only; never restores anything.
const valid=v=>typeof v==='string'&&v.trim().length>0;
export function planRollback({tenantId,installation,backup,approval,nowMs}={}){
 const deny=reason=>({state:'blocked',reason});
 if(!valid(tenantId)||!Number.isSafeInteger(nowMs)||nowMs<0)return deny('INVALID_CONTEXT');
 if(!installation||!backup||!approval||[installation,backup,approval].some(x=>x.tenantId!==tenantId))return deny('SCOPE_MISMATCH');
 if(!valid(installation.id)||backup.installationId!==installation.id||approval.installationId!==installation.id)return deny('SCOPE_MISMATCH');
 if(!valid(backup.id)||approval.backupId!==backup.id||!valid(installation.version)||approval.currentVersion!==installation.version||!valid(backup.version)||backup.version===installation.version)return deny('VERSION_OR_BACKUP_MISMATCH');
 if(installation.authorized!==true||approval.approved!==true||approval.revoked!==false||!Number.isSafeInteger(approval.expiresAt)||approval.expiresAt<=nowMs)return deny('NOT_AUTHORIZED');
 if(!valid(approval.authorId)||!valid(approval.qualifierId)||approval.authorId===approval.qualifierId||approval.qualified!==true)return deny('NOT_QUALIFIED');
 if(backup.integrityVerified!==true||backup.restoreTested!==true||backup.platform!==installation.platform||!valid(installation.platform)||installation.busy!==false)return deny('RECOVERY_UNAVAILABLE');
 return {state:'simulation_only',tenantId,installationId:installation.id,backupId:backup.id,fromVersion:installation.version,toVersion:backup.version};
}
