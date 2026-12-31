export const recoveryStatuses=Object.freeze(['TERMINAL','READY_FOR_AUTHORIZED_STEP','RECONCILE_WITH_AUTHORIZATION','MANUAL_UNKNOWN_OUTCOME','MANUAL_STALE_CLAIM','MANUAL_RECEIPT_MISMATCH','INVALID']);
const statuses=new Set(recoveryStatuses);
export const isRecoveryStatus=value=>statuses.has(value);
