// Reconciliation only; no external execution or authorization.
export async function reconcileTask({task,lookup,verify}){
 if(!task||!['running','reconcile'].includes(task.state)||typeof task.tenantId!=='string'||!task.tenantId.trim()||typeof task.key!=='string'||!task.key.trim()||typeof task.projectId!=='string'||!task.projectId.trim()||typeof task.runId!=='string'||!task.runId.trim()||typeof lookup!=='function'||typeof verify!=='function')throw Error('INVALID_RECONCILIATION');
 const scope=Object.freeze({tenantId:task.tenantId,key:task.key,projectId:task.projectId,runId:task.runId});
 const blocked=reason=>({...scope,action:'block',reason});
 try{
  const fetched=await lookup(scope);
  const evidence=fetched?structuredClone(fetched):null;
  if(!evidence||evidence.tenantId!==scope.tenantId||evidence.key!==scope.key||evidence.projectId!==scope.projectId||evidence.runId!==scope.runId||typeof evidence.receipt!=='string'||!evidence.receipt.trim())return blocked('MISSING_OR_MISMATCHED_EVIDENCE');
  if(await verify(structuredClone(evidence),scope)!==true)return blocked('UNVERIFIED_EVIDENCE');
  if(evidence.outcome==='completed')return {...scope,action:'confirm',receipt:evidence.receipt,...(['success','failure'].includes(evidence.controlResult)?{controlResult:evidence.controlResult}: {})};
  if(evidence.outcome==='not_executed'&&evidence.final===true)return {...scope,action:'request_retry',receipt:evidence.receipt};
  return blocked('UNCERTAIN_OUTCOME');
 }catch{return blocked('RECONCILIATION_FAILED');}
}
