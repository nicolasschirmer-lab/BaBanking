export function createRepairProposer({provider,loadContext,authorize=()=>false,maxContextBytes=131072}){
 if(typeof provider?.propose!=='function'||typeof loadContext!=='function'||typeof authorize!=='function'||!Number.isSafeInteger(maxContextBytes)||maxContextBytes<1024||maxContextBytes>524288)throw Error('INVALID_PROPOSER_CONFIG');
 return async ({claim,session,before})=>{
 if(claim?.agent!=='architecte'||claim.operation!=='repair'||session?.isolated!==true||before!==session.baseCommit||await authorize(claim)!==true)throw Error('FORBIDDEN');
 const context=await loadContext({claim,session});
 if(!context||typeof context.diagnostic!=='string'||!Array.isArray(context.files)||!context.files.length||context.files.length>20)throw Error('INVALID_REPAIR_CONTEXT');
 const seen=new Set();
 const files=context.files.map(f=>{if(typeof f.path!=='string'||!/^src\/[A-Za-z0-9_./-]+$/.test(f.path)||f.path.split('/').some(s=>!s||s==='.'||s==='..')||seen.has(f.path)||typeof f.content!=='string')throw Error('INVALID_CONTEXT_FILE');seen.add(f.path);return {path:f.path,content:f.content};});
 const payload={baseCommit:before,diagnostic:context.diagnostic,files};
 if(Buffer.byteLength(JSON.stringify(payload))>maxContextBytes)throw Error('CONTEXT_TOO_LARGE');
 if(await authorize(claim)!==true)throw Error('FORBIDDEN');
 const result=await provider.propose(payload);
 if(typeof result?.patch!=='string'||!result.patch.startsWith('diff --git ')||Buffer.byteLength(result.patch)>262144)throw Error('INVALID_PATCH');
 return result.patch;
 };
}
