import {createServer} from 'node:https';
import {openAgentMissionStore} from './maestro-agent-mission-store.js';
import {createAgentMissionHandler} from './maestro-agent-mission-http.js';
import {createAgentMissionExecutor} from './maestro-agent-mission-executor.js';
import {createEvidenceSigner} from './maestro-agent-evidence-signature.js';
export function createAgentServer({filename,agent,actor,token,tls,privateKey,handlers,authorize,authorizeRecovery=()=>false,maxPending=32}){
 if(typeof authorize!=='function'||typeof authorizeRecovery!=='function'||!tls?.key||!tls?.cert||!Number.isSafeInteger(maxPending)||maxPending<1||maxPending>256)throw Error('INVALID_SERVER_CONFIG');
 const signEvidence=createEvidenceSigner({agent,privateKey});
 const store=openAgentMissionStore({filename,agent,authorize,authorizeRecovery});
 let server,closing=false,active=0;const pending=new Map();
 try{
 const executor=createAgentMissionExecutor({agent,actor,store,handlers,authorize,signEvidence});
 function pump(){if(closing||active||!pending.size)return;const [key,claim]=pending.entries().next().value;pending.delete(key);active++;Promise.resolve().then(()=>executor.execute(claim)).catch(()=>{}).finally(()=>{active--;pump();});}
 function recover(scope,{after=0,limit=maxPending}={}){
  if(closing)throw Error('SERVER_CLOSING');
  if(!Number.isSafeInteger(limit)||limit<1||limit>256)throw Error('INVALID_RECOVERY_SCOPE');
  const free=maxPending-pending.size;
  if(free<=0)throw Error('QUEUE_FULL');
  const page=store.recoveryPage(scope,{after,limit:Math.min(limit,free)});
  let queued=0,alreadyQueued=0,denied=page.denied;const reconcile=[];
  for(const entry of page.entries){
   const c=entry.claim;
   if(entry.disposition==='reconcile_running'){reconcile.push(c);continue;}
   if(pending.has(c.idempotencyKey)){alreadyQueued++;continue;}
   if(authorize({...c,action:'execute'})!==true){denied++;continue;} // executor and store also recheck
   pending.set(c.idempotencyKey,c);queued++;
  }
  if(queued)queueMicrotask(pump);
  return Object.freeze({queued,alreadyQueued,reconcile:Object.freeze(reconcile),denied,nextCursor:page.nextCursor,hasMore:page.hasMore});
 }
 const handler=createAgentMissionHandler({token,authorize:async request=>!closing&&await authorize(request)===true,store:{lookup:c=>store.lookup(c),reserve:c=>{
 if(closing)throw Error('SERVER_CLOSING');
 const result=store.reserve(c);
 if(result.state==='reserved'&&!pending.has(c.idempotencyKey)){
 if(pending.size>=maxPending)throw Error('QUEUE_FULL');
 pending.set(c.idempotencyKey,Object.freeze({...c}));queueMicrotask(pump);
 }return result;
 }}});
 server=createServer({...tls,minVersion:'TLSv1.2'},handler);server.requestTimeout=30000;server.headersTimeout=10000;
 return Object.freeze({server,recover,status:()=>({active,pending:pending.size,closing}),close:async()=>{if(active||pending.size)throw Error('MISSIONS_PENDING');closing=true;try{if(server.listening)await new Promise((resolve,reject)=>server.close(e=>e?reject(e):resolve()));}finally{store.close();}}});
 }catch(e){store.close();throw e;}
}
