const valid=v=>typeof v==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(v);
export function encodeFallbackBinding(task,target){
 if(![task?.tenantId,task?.projectId,task?.runId,task?.id,target?.runId].every(valid)||target.tenantId!==task.tenantId||target.projectId!==task.projectId||target.itemId!==task.id)throw Error('INVALID_BINDING');
 return JSON.stringify({version:1,tenantId:task.tenantId,projectId:task.projectId,fallbackRunId:task.runId,itemId:task.id,circuitRunId:target.runId});
}
export function decodeFallbackBinding(task,evidence){
 if(typeof evidence!=='string'||evidence.length>4096)throw Error('INVALID_BINDING');
 let b;try{b=JSON.parse(evidence);}catch{throw Error('INVALID_BINDING');}
 if(b?.version!==1||b.tenantId!==task.tenantId||b.projectId!==task.projectId||b.fallbackRunId!==task.runId||b.itemId!==task.id)throw Error('INVALID_BINDING');
 const target={tenantId:b.tenantId,projectId:b.projectId,itemId:b.itemId,runId:b.circuitRunId};
 if(encodeFallbackBinding(task,target)!==evidence)throw Error('INVALID_BINDING');
 return Object.freeze(target);
}
