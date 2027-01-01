// MAE-004 — bounded retry decisions; no timers or external side effects.
const transient=new Set(['TIMEOUT','NETWORK_UNAVAILABLE','RATE_LIMIT','SERVICE_UNAVAILABLE']);
export function retryDecision({code,attempt,maxAttempts=4,baseDelayMs=1000,maxDelayMs=60000,retryAfterMs=0,idempotent=false}){
 if(typeof code!=='string'||!code.trim()||![attempt,maxAttempts,baseDelayMs,maxDelayMs,retryAfterMs].every(Number.isSafeInteger)||attempt<1||maxAttempts<1||maxAttempts>20||baseDelayMs<1||maxDelayMs<baseDelayMs||retryAfterMs<0||typeof idempotent!=='boolean')throw Error('Paramètres de relance invalides.');
 if(!transient.has(code))return {action:'block',reason:'NON_TRANSIENT',delayMs:0};
 if(!idempotent)return {action:'block',reason:'UNSAFE_REPLAY',delayMs:0};
 if(attempt>=maxAttempts)return {action:'block',reason:'ATTEMPTS_EXHAUSTED',delayMs:0};
 if(retryAfterMs>maxDelayMs)return {action:'block',reason:'RETRY_WINDOW_EXCEEDED',delayMs:0};
 return {action:'retry',reason:'TRANSIENT',delayMs:Math.max(retryAfterMs,Math.min(maxDelayMs,baseDelayMs*2**(attempt-1)))};
}
