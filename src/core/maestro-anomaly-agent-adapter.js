const operations=Object.freeze({architecte:['diagnose','repair'],eclaireur:['retest'],sentinelle:['qualify'],maestro:['close']});
export function createAnomalyAgentAdapter({agent,transport,authorize=()=>false}){
 if(!Object.hasOwn(operations,agent)||typeof transport?.submit!=='function'||typeof transport?.lookup!=='function')throw Error('INVALID_AGENT_TRANSPORT');
 function validate(claim){
 if(!claim||claim.action!=='claimed'||claim.agent!==agent||!operations[agent].includes(claim.operation)||!['tenantId','projectId','anomalyId'].every(k=>typeof claim[k]==='string'&&claim[k].trim()&&claim[k].length<=256)||!Number.isSafeInteger(claim.expectedVersion)||claim.expectedVersion<0||claim.idempotencyKey!==JSON.stringify([claim.tenantId,claim.projectId,claim.anomalyId,claim.expectedVersion,claim.operation]))throw Error('INVALID_CLAIM');
 return Object.freeze({action:'claimed',tenantId:claim.tenantId,projectId:claim.projectId,anomalyId:claim.anomalyId,expectedVersion:claim.expectedVersion,operation:claim.operation,agent,idempotencyKey:claim.idempotencyKey});
 }
 return Object.freeze({
 async submit(claim){const c=validate(claim);if(authorize({...c,action:'submit'})!==true)throw Error('FORBIDDEN');await transport.submit(c);if(authorize({...c,action:'submit'})!==true)throw Error('AUTHORIZATION_CHANGED');},
 async lookup(claim){const c=validate(claim);if(authorize({...c,action:'lookup'})!==true)throw Error('FORBIDDEN');const evidence=await transport.lookup(c);if(authorize({...c,action:'lookup'})!==true)throw Error('FORBIDDEN');if(evidence==null)return null;if(!['tenantId','projectId','anomalyId','expectedVersion','operation','agent','idempotencyKey'].every(k=>evidence[k]===c[k]))throw Error('EVIDENCE_SCOPE_MISMATCH');return Object.freeze({...evidence});}
 });
}
