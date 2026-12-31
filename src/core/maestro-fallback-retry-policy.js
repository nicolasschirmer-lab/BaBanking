const statuses=new Set(['completed','failed','reconciliation-required','nothing-pending','no-accessible-work','budget-exhausted','execution-unavailable']);
export function nextFallbackRetry({status,previousFailures=0,now,baseMs=60000,maxMs=3600000}){
 if(!statuses.has(status)||![previousFailures,now,baseMs,maxMs].every(Number.isSafeInteger)||previousFailures<0||now<0||baseMs<1||maxMs<baseMs||now>Number.MAX_SAFE_INTEGER-maxMs)throw Error('INVALID_RETRY');
 if(status==='completed'||status==='nothing-pending')return {failures:0,retryAt:null};
 if(status==='budget-exhausted')return {failures:previousFailures,retryAt:null,suspended:true};
 const failures=Math.min(previousFailures+1,53);
 const delay=Math.min(maxMs,baseMs*2**Math.min(failures-1,52));
 return {failures,retryAt:now+delay};
}
