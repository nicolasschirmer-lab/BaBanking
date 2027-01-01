// Pure recovery policy. Observations must be authenticated by the caller.
export function classifyRecovery(record, observation=null) {
 const hold=reason=>({action:'HOLD',reason});
 if(!record||typeof record.token!=='string'||!record.workId||!Number.isSafeInteger(record.revision)||record.revision<0)return hold('invalid-record');
 if(record.state==='RELEASED')return {action:'NONE'};
 if(record.leasePresent!==true)return {action:'INCIDENT',reason:'missing-lease'};
 if(!['RESERVED','STARTING','RUNNING','STOPPING','STOPPED','RECONCILIATION_REQUIRED'].includes(record.state))return hold('unknown-state');
 if(record.state==='RESERVED')return hold('verify-reservation');
 if(!record.executionId)return hold('resolve-execution-identity');
 if(observation?.verified!==true||observation.token!==record.token||observation.workId!==record.workId||observation.executionId!==record.executionId)return hold('unverified-observation');
 if(observation.state==='RUNNING')return record.state==='STOPPED'?{action:'INCIDENT',reason:'contradictory-state'}:hold('agent-active');
 if(observation.state!=='STOPPED')return hold('unknown-agent-state');
 if(record.state==='STOPPED')return {action:'RELEASE_CANDIDATE',token:record.token,revision:record.revision,executionId:record.executionId};
 if(['RUNNING','STOPPING'].includes(record.state))return {action:'CONFIRM_STOP_CANDIDATE',token:record.token,revision:record.revision,executionId:record.executionId};
 return hold('manual-reconciliation-required');
}
