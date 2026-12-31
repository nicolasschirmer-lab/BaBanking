// Host explicitly starts this driver. No automatic startup or external permissions.
export function createFallbackPeriodic({runtime,intervalMs=60000,clock=Date.now,onError, schedule=setTimeout,cancel=clearTimeout}){
 if(typeof runtime?.cycle!=='function'||![clock,onError,schedule,cancel].every(f=>typeof f==='function')||!Number.isSafeInteger(intervalMs)||intervalMs<1000||intervalMs>86400000)throw Error('INVALID_CONFIGURATION');
 let running=false,timer=null,inflight=null;
 function arm(){if(running)timer=schedule(tick,intervalMs);}
 function tick(){timer=null;if(!running||inflight)return;inflight=Promise.resolve().then(()=>runtime.cycle({now:clock()})).catch(async()=>{try{await onError({status:'cycle-error'});}catch{running=false;}}).finally(()=>{inflight=null;arm();});}
 return Object.freeze({start(){if(running||inflight)return false;running=true;arm();return true;},async stop(){running=false;if(timer!==null){cancel(timer);timer=null;}await inflight;},status(){return {running,busy:inflight!==null};}});
}
