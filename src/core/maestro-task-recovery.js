// Pure recovery planner. Never executes external actions or grants permissions.
export function planTaskRecovery(tasks){
 if(!Array.isArray(tasks))throw Error('INVALID_TASKS');
 const seen=new Set();
 return tasks.map(t=>{
  if(!t||typeof t.key!=='string'||!t.key.trim()||seen.has(t.key)||!['pending','running','completed','reconcile'].includes(t.state))throw Error('INVALID_TASK');
  seen.add(t.key);
  if(t.state==='completed'){
   if(typeof t.receipt!=='string'||!t.receipt.trim())throw Error('MISSING_RECEIPT');
   return {key:t.key,action:'skip',reason:'COMPLETION_RECORDED'};
  }
  if(t.state==='pending')return {key:t.key,action:'claim',reason:'NOT_STARTED'};
  return {key:t.key,action:'reconcile',reason:'EXTERNAL_OUTCOME_UNKNOWN'};
 });
}
