export const TASK_SCOPE_FIELDS=Object.freeze(['tenantId','projectId','runId','key']);
export const TASK_IDENTITY_FIELDS=Object.freeze([...TASK_SCOPE_FIELDS,'agent']);
export function validTaskScope(scope,{maxLength=Infinity,includeAgent=false}={}){
 return (includeAgent?TASK_IDENTITY_FIELDS:TASK_SCOPE_FIELDS).every(k=>typeof scope?.[k]==='string'&&!!scope[k].trim()&&scope[k].length<=maxLength);
}
export function taskScopeKey(scope){return JSON.stringify(TASK_SCOPE_FIELDS.map(k=>scope[k]));}
