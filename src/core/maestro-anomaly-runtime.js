import {openAgentTelemetryStore} from './maestro-agent-telemetry-store.js';
import {summarizeAgentTelemetry} from './maestro-agent-telemetry.js';
import {buildAgentSupervision} from './maestro-agent-supervision.js';
import {createAnomalyAgentRuntime} from './maestro-anomaly-agent-runtime.js';
import {createAnomalyCoordinator} from './maestro-anomaly-coordinator.js';
import {createAnomalyMonitor} from './maestro-anomaly-monitor.js';
import {createAnomalyScheduler} from './maestro-anomaly-scheduler.js';
import {openAnomalyStore} from './maestro-anomaly-store.js';
import {openAnomalyActionStore} from './maestro-anomaly-action-store.js';
import {openSchedulerStore} from './maestro-scheduler-store.js';
export function createAnomalyRuntime({filename,scope,agents,agentConfig,fetchImpl,authorize=()=>false,verify,verifyCompletion,intervalMs=60000,maxActions=50,schedule,cancel,now}){
 if(!scope||!['tenantId','projectId'].every(k=>typeof scope[k]==='string'&&scope[k].trim()&&scope[k].length<=256))throw Error('INVALID_SCOPE');
 const s=Object.freeze({tenantId:scope.tenantId,projectId:scope.projectId});
 let closed=false,anomalies,actions,journal,scheduler,telemetry,telemetryHealthy=true,journalHealthy=true;
 const allowed=p=>!closed&&authorize({...p,...s})===true;
 if(agentConfig!==undefined&&agents!==undefined)throw Error('AMBIGUOUS_AGENT_CONFIG');
 if(agentConfig!==undefined&&(typeof verify!=='function'||typeof verifyCompletion!=='function'))throw Error('EVIDENCE_VERIFIERS_REQUIRED');
 try{
 telemetry=openAgentTelemetryStore({filename,authorize:allowed});
 const configuredAgents=agentConfig!==undefined?createAnomalyAgentRuntime({config:agentConfig,authorize:allowed,fetchImpl,onFailure:()=>{telemetryHealthy=false;},onEvent:event=>telemetry.record(s,event)}):agents;
 anomalies=openAnomalyStore({filename});
 actions=openAnomalyActionStore({filename,authorize:allowed});
 journal=openSchedulerStore({filename,authorize:allowed});
 const coordinator=createAnomalyCoordinator({anomalies,actions,agents:configuredAgents,authorize:allowed,verify,verifyCompletion});
 const monitor=createAnomalyMonitor({anomalies,coordinator,listScopes:()=>[s],authorize:allowed,maxActions});
 scheduler=createAnomalyScheduler({monitor,intervalMs,schedule,cancel,now,authorize:p=>allowed({...p,action:'scheduler:'+p.action})&&(p.action!=='tick'||journalHealthy),onEvent:event=>{try{journal.record(s,event);}catch{journalHealthy=false;}}});
 return Object.freeze({
 start:()=>!closed&&journalHealthy&&scheduler.start(),
 stop:()=>!closed&&scheduler.stop(),
 status:()=>({...scheduler.status(),journalHealthy,telemetryHealthy,closed}),
 agentSummary:()=>{if(!allowed({action:'supervision:agents'}))throw Error('FORBIDDEN');return buildAgentSupervision({configuredAgents:configuredAgents??{},actions:actions.list(s)});},
 telemetrySummary:()=>{if(!allowed({action:'supervision:agents'}))throw Error('FORBIDDEN');return summarizeAgentTelemetry(telemetry.list(s));},
 history:options=>{if(closed)throw Error('RUNTIME_CLOSED');return journal.list(s,options);},
 acceptEvidence:(id,evidence)=>{if(closed)throw Error('RUNTIME_CLOSED');return coordinator.acceptEvidence(s,id,evidence);},
 close:()=>{if(closed)return;if(scheduler.status().active||scheduler.status().inFlight)throw Error('STOP_SCHEDULER_FIRST');closed=true;telemetry.close();journal.close();actions.close();anomalies.close();}
 });
 }catch(e){telemetry?.close();journal?.close();actions?.close();anomalies?.close();throw e;}
}
