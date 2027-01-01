// Transport contract, not a live agent connector.
export function createAgentAdapter({agent,transport,verifyReceipt}){
 if(!['architecte','eclaireur','sentinelle'].includes(agent)||typeof transport?.lookup!=='function'||typeof verifyReceipt!=='function')throw Error('INVALID_ADAPTER');
 function scope(s){
  if(!['tenantId','projectId','runId','key'].every(k=>typeof s?.[k]==='string'&&s[k].trim()))throw Error('INVALID_SCOPE');
  return Object.freeze({tenantId:s.tenantId,projectId:s.projectId,runId:s.runId,key:s.key,agent,...(s.attempt!==undefined?{attempt:s.attempt}:{})});
 }
 return Object.freeze({
  async lookup(s){return transport.lookup(scope(s));},
  async verify(e,s){
   const target=scope(s);
   if(!e||!Object.keys(target).every(k=>e[k]===target[k])||typeof e.receipt!=='string'||!e.receipt.trim())return false;
   return await verifyReceipt(structuredClone(e),target)===true;
  }
 });
}
