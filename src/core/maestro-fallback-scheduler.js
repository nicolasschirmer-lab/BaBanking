import {orderFallbackScan} from './maestro-fallback-scan-order.js';
// One bounded cycle; host owns scheduling, durable state, credentials and evidence.
export function createFallbackScheduler({listScopes,authorize,execute,journal,maxScopes=20,readAnchor,writeAnchor}){
 if(![listScopes,authorize,execute,journal].every(f=>typeof f==='function')||!Number.isSafeInteger(maxScopes)||maxScopes<1||maxScopes>100)throw Error('INVALID_CONFIGURATION');
 if((readAnchor!==undefined||writeAnchor!==undefined)&&![readAnchor,writeAnchor].every(f=>typeof f==='function'))throw Error('INVALID_CONFIGURATION');
 let busy=false,anchor=null;
 return async function cycle({now}){
 if(!Number.isSafeInteger(now)||now<0)throw Error('INVALID_TIME');
 if(busy)return {status:'busy'};
 busy=true;
 try{
 const scopes=orderFallbackScan(await listScopes(),readAnchor?await readAnchor():anchor);
 let checked=0;
 for(const {key,entry} of scopes){
 if(checked>=maxScopes)break;
 checked++;const scope=entry.scope;anchor=key;if(writeAnchor)await writeAnchor(scope);
 if(entry.retryAt!=null&&(!Number.isSafeInteger(entry.retryAt)||entry.retryAt>now))continue;
 const action=entry.pending===true?'continue':'plan';
 let allowed;
 try{allowed=await authorize(scope,action);}catch{await journal({scope,action,status:'execution-unavailable',now});continue;}
 if(allowed!==true)continue;
 let result;
 try{result=await execute({scope,action});}catch{await journal({scope,action,status:'execution-unavailable',now});continue;}
 const status=result?.status;
 if(!['completed','failed','reconciliation-required','nothing-pending','no-accessible-work','budget-exhausted'].includes(status))throw Error('INVALID_STATUS');
 await journal({scope,action,status,now});
 if(status==='completed')return {status:'productive',checked};
 }
 return {status:'cycle-exhausted',checked};
 }finally{busy=false;}
 };
}
