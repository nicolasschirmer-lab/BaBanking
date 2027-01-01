export function createAnomalyScheduler({monitor,authorize=()=>false,intervalMs=60000,maxHistory=100,onEvent=()=>{},schedule=setTimeout,cancel=clearTimeout,now=()=>new Date().toISOString()}){
 if(typeof monitor?.tick!=='function'||!Number.isSafeInteger(intervalMs)||intervalMs<1000||intervalMs>86400000||!Number.isSafeInteger(maxHistory)||maxHistory<1||maxHistory>1000)throw Error('INVALID_SCHEDULER');
 let active=false,timer=null,inFlight=false,generation=0;
 const history=[];
 function record(event){
 const item=Object.freeze({...event,at:now()});history.push(item);if(history.length>maxHistory)history.shift();
 try{onEvent(item);}catch{}
 }
 function arm(g){if(active&&g===generation)timer=schedule(()=>{timer=null;void run(g);},intervalMs);}
 async function run(g){
 if(!active||g!==generation||inFlight)return;
 inFlight=true;
 try{
 if(authorize({action:'tick'})!==true){active=false;record({state:'blocked',reason:'FORBIDDEN'});return;}
 const result=await monitor.tick();
 record({state:'completed',processed:Array.isArray(result?.results)?result.results.length:0});
 }catch{record({state:'failed',reason:'SCHEDULER_TICK_FAILED'});}
 finally{inFlight=false;arm(g);}
 }
 function start(){
 if(active||inFlight)return false;
 if(authorize({action:'start'})!==true)return false;
 active=true;generation++;arm(generation);return true;
 }
 function stop(){
 if(authorize({action:'stop'})!==true)return false;
 active=false;generation++;if(timer!==null){cancel(timer);timer=null;}return true;
 }
 return Object.freeze({start,stop,status:()=>({active,inFlight,intervalMs}),history:()=>history.slice()});
}
