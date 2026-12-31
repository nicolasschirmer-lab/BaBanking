import {fallbackScopeKey,orderFallbackScan} from './maestro-fallback-scan-order.js';
// One bounded cycle; host owns scheduling, durable state, credentials and evidence.
export function createFallbackScheduler({listScopes,authorize,execute,journal,maxScopes=20,readCursor,writeCursor,readAnchor,writeAnchor}){
 if(![listScopes,authorize,execute,journal].every(f=>typeof f==='function')||!Number.isSafeInteger(maxScopes)||maxScopes<1||maxScopes>100)throw Error('INVALID_CONFIGURATION');
 let busy=false,cursor=0;
 return async function cycle({now}){
 if(!Number.isSafeInteger(now)||now<0)throw Error('INVALID_TIME');
 if(busy)return {status:'busy'};
 busy=true;
 try{
 let scopes=await listScopes();
 if(!Array.isArray(scopes))throw Error('INVALID_SCOPES');
 const seen=new Set();let checked=0;
 const anchored=typeof readAnchor==='function'&&typeof writeAnchor==='function';
 if(anchored)scopes=orderFallbackScan(scopes,await readAnchor()).map(x=>x.entry);
 const saved=anchored?0:readCursor?await readCursor():cursor;
 if(!Number.isSafeInteger(saved)||saved<0)throw Error('INVALID_CURSOR');
 const start=scopes.length?saved%scopes.length:0;
 for(let offset=0;offset<scopes.length;offset++){
 const index=(start+offset)%scopes.length;const entry=scopes[index];
 const scope=entry?.scope;
 const canonical=fallbackScopeKey(scope);
 if(seen.has(canonical))continue;seen.add(canonical);
 if(checked>=maxScopes)break;checked++;cursor=(index+1)%scopes.length;if(anchored)await writeAnchor(scope);else if(writeCursor)await writeCursor(cursor);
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
