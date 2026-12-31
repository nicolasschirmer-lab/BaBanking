import {openAnomalyStore} from './maestro-anomaly-store.js';
import {openTaskStore} from './maestro-task-store.js';
import {createMaestroOrchestrator} from './maestro-orchestrator.js';
import {openSecurityRuntime} from './maestro-security-runtime.js';
import {createMaestroApiServer} from './maestro-api-server.js';
export function openMaestroApplication({filename,authorizeAdmin,authorizeEngine,verifyIdentity,token,repository,ref,fetchImpl,onDiagnostic,sessionOptions}){
 const store=openTaskStore({filename});let security,anomalies;
 try{
 anomalies=openAnomalyStore({filename});
 const persistDiagnostic=async diagnostic=>{
  const entry=anomalies.record(diagnostic,new Date().toISOString());
  if(typeof onDiagnostic==='function')await onDiagnostic(diagnostic);
  return entry;
 };
 const engine=createMaestroOrchestrator({store,authorize:authorizeEngine,token,repository,ref,fetchImpl,onDiagnostic:persistDiagnostic});
 // Dashboard gateway checks authenticated principal and every task grant before this read-only engine call.
 const reader=createMaestroOrchestrator({store,authorize:({action})=>action==='read',token,repository,ref,fetchImpl});
 security=openSecurityRuntime({filename,authorizeAdmin,verifyIdentity,listTaskScopes:store.listTaskScopes,listAnomalies:anomalies.list,orchestrator:{status:reader.status},sessionOptions});
 const server=createMaestroApiServer(security);
 let closed=false;
 return Object.freeze({server,security,engine,async close(){
 if(closed)return;closed=true;
 try{if(server.listening)await new Promise((resolve,reject)=>server.close(e=>e?reject(e):resolve()));}
 finally{try{security.close();}finally{try{anomalies?.close();}finally{store.close();}}}
 }});
 }catch(e){try{security?.close();}finally{try{anomalies?.close();}finally{store.close();}}throw e;}
}
