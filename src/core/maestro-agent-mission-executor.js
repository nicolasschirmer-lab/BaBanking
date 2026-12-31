const operations={architecte:['diagnose','repair'],eclaireur:['retest'],sentinelle:['qualify'],maestro:['close']};
export function createAgentMissionExecutor({agent,actor,store,handlers,authorize=()=>false,signEvidence,now=()=>new Date().toISOString()}){
 if(!Object.hasOwn(operations,agent)||typeof actor!=='string'||!actor.trim()||!store||!handlers||typeof authorize!=='function'||typeof signEvidence!=='function')throw Error('INVALID_EXECUTOR_CONFIG');
 async function execute(claim){
 if(!claim||claim.agent!==agent||!operations[agent].includes(claim.operation))throw Error('INVALID_MISSION');
 const c=Object.freeze({action:'claimed',agent,tenantId:claim.tenantId,projectId:claim.projectId,anomalyId:claim.anomalyId,expectedVersion:claim.expectedVersion,operation:claim.operation,idempotencyKey:claim.idempotencyKey});
 if(!Object.hasOwn(handlers,c.operation)||typeof handlers[c.operation]!=='function')return {state:'blocked',reason:'HANDLER_UNAVAILABLE'};
 if(await authorize({action:'execute',claim:c})!==true)return {state:'blocked',reason:'FORBIDDEN'};
 if(!store.claim(c))return {state:'unchanged'};
 try{
 if(await authorize({action:'execute',claim:c})!==true)return {state:'uncertain',reason:'AUTHORIZATION_CHANGED'};
 const result=await handlers[c.operation](c);
 if(!result||!['success','failure'].includes(result.outcome)||typeof result.receipt!=='string'||!result.receipt.trim())throw Error('INVALID_RESULT');
 if(await authorize({action:'complete',claim:c})!==true)return {state:'uncertain',reason:'AUTHORIZATION_CHANGED'};
 const evidence=Object.freeze({...c,actor,receipt:result.receipt,outcome:result.outcome,at:now()});
 const signature=await signEvidence(evidence);
 if(typeof signature!=='string'||!signature.trim()||signature.length>8192)throw Error('INVALID_SIGNATURE');
 if(await authorize({action:'complete',claim:c})!==true)return {state:'uncertain',reason:'AUTHORIZATION_CHANGED'};
 if(!store.complete(c,{...evidence,signature}))return {state:'uncertain',reason:'COMPLETION_NOT_RECORDED'};
 return {state:'completed',outcome:result.outcome};
 }catch{return {state:'uncertain',reason:'EXECUTION_OR_EVIDENCE_UNCERTAIN'};}
 }
 return Object.freeze({execute});
}
