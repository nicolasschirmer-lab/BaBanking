// Bridge to trusted task-aware agent transports. No implicit translation of legacy claims.
const roles=Object.freeze({repair:'architecte',replay:'eclaireur',qualification:'sentinelle'});
export function createCircuitAgentBridge({transports,authorize,verifyReceipt}){
 if(typeof authorize!=='function'||typeof verifyReceipt!=='function'||!Object.values(roles).every(role=>typeof transports?.[role]?.execute==='function'))throw Error('INVALID_BRIDGE');
 return Object.freeze(Object.fromEntries(Object.entries(roles).map(([phase,role])=>[phase,async task=>{
 if(!task||!['tenantId','projectId','runId','taskKey','subjectId'].every(k=>typeof task[k]==='string'&&task[k].trim())||!Number.isSafeInteger(task.attempt)||task.attempt<1||task.taskKey!==[task.tenantId,task.projectId,task.runId,phase,task.attempt].join('/'))throw Error('INVALID_TASK');
 const request=structuredClone(task);
 const scope=Object.freeze({tenantId:request.tenantId,projectId:request.projectId,runId:request.runId,taskKey:request.taskKey,subjectId:request.subjectId,role,phase});
 if(await authorize(scope)!==true)throw Error('FORBIDDEN');
 const receipt=await transports[role].execute(structuredClone(request));
 if(!receipt||!Object.keys(scope).every(k=>receipt[k]===scope[k])||receipt.result?.taskKey!==scope.taskKey)throw Error('RECEIPT_SCOPE_MISMATCH');
 const snapshot=structuredClone(receipt);
 if(await verifyReceipt(structuredClone(snapshot),scope)!==true)throw Error('INVALID_RECEIPT');
 if(await authorize(scope)!==true)throw Error('AUTHORIZATION_CHANGED');
 return snapshot.result;
 }]))); 
}
