export function createAnomalyExecutor({store,agents,authorize=()=>false}){
 if(typeof store?.claim!=='function'||!agents)throw Error('INVALID_EXECUTOR');
 async function execute(plan){
 if(!plan||!['architecte','eclaireur','sentinelle','maestro'].includes(plan.agent))return {action:'block',reason:'INVALID_AGENT'};
 const agent=Object.hasOwn(agents,plan.agent)?agents[plan.agent]:null;
 if(typeof agent?.submit!=='function')return {action:'block',reason:'AGENT_UNAVAILABLE'};
 if(authorize(plan)!==true)return {action:'block',reason:'FORBIDDEN'};
 const claimed=store.claim(plan);
 if(claimed.action!=='claimed')return claimed;
 try{
 if(authorize(claimed)!==true)return {action:'reconcile',reason:'AUTHORIZATION_CHANGED',idempotencyKey:claimed.idempotencyKey};
 await agent.submit(Object.freeze({...claimed}));
 return {action:'reconcile',reason:'AWAITING_VERIFIED_EVIDENCE',idempotencyKey:claimed.idempotencyKey};
 }catch{
 return {action:'reconcile',reason:'SUBMISSION_UNCERTAIN',idempotencyKey:claimed.idempotencyKey};
 }
 }
 return Object.freeze({execute});
}
