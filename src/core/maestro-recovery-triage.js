// Read-only recovery triage. Never dispatches or authorizes a task.
export function classifyRecovery({run,receipt,version,projectRevision}={}){
 if(!run||typeof run.state!=='string')return 'INVALID';
 if(['closed','blocked','rejected'].includes(run.state))return 'TERMINAL';
 if(['repair','replay','qualification'].includes(run.state))return 'READY_FOR_AUTHORIZED_STEP';
 if(run.state!=='inflight'||!run.task||typeof run.task.key!=='string'||!run.task.key||!Number.isSafeInteger(version)||!Number.isSafeInteger(projectRevision)||!Number.isSafeInteger(run.task.claimVersion)||!Number.isSafeInteger(run.task.projectRevision))return 'INVALID';
 if(run.task.claimVersion!==version||run.task.projectRevision!==projectRevision)return 'MANUAL_STALE_CLAIM';
 if(receipt==null)return 'MANUAL_UNKNOWN_OUTCOME';
 if(receipt.result?.taskKey!==run.task.key||receipt.claimVersion!==version)return 'MANUAL_RECEIPT_MISMATCH';
 return 'RECONCILE_WITH_AUTHORIZATION';
}
