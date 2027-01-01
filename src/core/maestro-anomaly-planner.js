const steps=Object.freeze({
 open:['architecte','diagnose'],
 diagnosing:['architecte','repair'],
 retesting:['eclaireur','retest'],
 qualifying:['sentinelle','qualify'],
 qualified:['maestro','close']
});
export function planAnomalyAction(entry,{maxRepairs=3}={}){
 if(!entry||!['tenantId','projectId','id'].every(k=>typeof entry[k]==='string'&&entry[k].trim())||!Number.isSafeInteger(entry.version)||entry.version<0||!Array.isArray(entry.lifecycle??[])||!Number.isSafeInteger(maxRepairs)||maxRepairs<1||maxRepairs>20)throw Error('INVALID_ANOMALY_PLAN');
 const scope={tenantId:entry.tenantId,projectId:entry.projectId,anomalyId:entry.id,expectedVersion:entry.version};
 if(entry.status==='closed')return {...scope,action:'skip',reason:'CLOSED'};
 if(!Object.hasOwn(steps,entry.status))throw Error('INVALID_ANOMALY_STATUS');
 const repairs=(entry.lifecycle??[]).filter(e=>e.action==='repair').length;
 if(['open','diagnosing'].includes(entry.status)&&repairs>=maxRepairs)return {...scope,action:'block',reason:'REPAIR_LIMIT_REACHED'};
 const [agent,operation]=steps[entry.status];
 return {...scope,action:'plan',agent,operation,requiresAuthorization:true,requiresEvidence:true,idempotencyKey:JSON.stringify([scope.tenantId,scope.projectId,scope.anomalyId,scope.expectedVersion,operation])};
}
