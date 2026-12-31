// Read-only recovery decision. A reservation is not proof of execution.
export function classifyFallbackRecovery({projectId,runId,records}) {
 if(typeof projectId!=='string'||!projectId.trim()||typeof runId!=='string'||!runId.trim()||!Array.isArray(records)) throw new TypeError('Invalid recovery scope');
 const seen=new Set(),pending=[];
 for(const record of records){
  if(!record||record.projectId!==projectId||record.runId!==runId||typeof record.id!=='string'||!record.id.trim()||seen.has(record.id)||!['reserved','completed','failed'].includes(record.status)) throw new Error('Invalid recovery record');
  seen.add(record.id);
  if(record.status==='reserved')pending.push(record.id);
 }
 return {status:pending.length?'reconciliation-required':'planning-allowed',attempted:[...seen],pending};
}
