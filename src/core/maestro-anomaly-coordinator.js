import {planAnomalyAction} from './maestro-anomaly-planner.js';
import {createAnomalyExecutor} from './maestro-anomaly-executor.js';
import {reconcileAnomalyEvidence} from './maestro-anomaly-evidence.js';
export function createAnomalyCoordinator({anomalies,actions,agents,authorize=()=>false,verify=()=>false,verifyCompletion=()=>false}){
 const executor=createAnomalyExecutor({store:actions,agents,authorize});
 async function advance(scope,id){
 if(authorize({...scope,anomalyId:id,action:'advance'})!==true)return {action:'block',reason:'FORBIDDEN'};
 const entry=anomalies.list(scope).find(e=>e.id===id);
 if(!entry)return {action:'block',reason:'ANOMALY_NOT_FOUND'};
 const plan=planAnomalyAction(entry);
 if(plan.action!=='plan')return plan;
 const existing=actions.list(scope).find(a=>a.anomalyId===id&&a.expectedVersion===plan.expectedVersion&&a.operation===plan.operation);
 if(existing?.state==='claimed'){
 const pending={action:'reconcile',reason:'AWAITING_VERIFIED_EVIDENCE',idempotencyKey:plan.idempotencyKey};
 const agent=Object.hasOwn(agents,plan.agent)?agents[plan.agent]:null;
 if(typeof agent?.lookup!=='function')return pending;
 const claim=Object.freeze({...plan,action:'claimed'});
 if(authorize({...claim,action:'lookupEvidence'})!==true)return {action:'block',reason:'FORBIDDEN'};
 let evidence;
 try{evidence=await agent.lookup(claim);}catch{return {...pending,reason:'EVIDENCE_LOOKUP_FAILED'};}
 if(evidence==null)return pending;
 return acceptEvidence(scope,id,evidence);
 }
 if(existing?.state==='reserved')return executor.execute(plan);
 const reservation=actions.reserve(entry);
 return reservation.action==='reserved'?executor.execute(reservation):reservation;
 }
 async function acceptEvidence(scope,id,evidence){
 if(authorize({...scope,anomalyId:id,action:'acceptEvidence'})!==true)return {action:'block',reason:'FORBIDDEN'};
 const entry=anomalies.list(scope).find(e=>e.id===id);
 if(!entry)return {action:'block',reason:'ANOMALY_NOT_FOUND'};
 const plan=planAnomalyAction(entry);
 if(plan.action!=='plan')return plan;
 const existing=actions.list(scope).find(a=>a.anomalyId===id&&a.expectedVersion===plan.expectedVersion&&a.operation===plan.operation&&a.agent===plan.agent&&a.state==='claimed');
 if(!existing)return {action:'block',reason:'NOT_CLAIMED'};
 const claim={...plan,action:'claimed'};
 const decision=await reconcileAnomalyEvidence({claim,evidence,verify});
 if(decision.action!=='transition')return decision;
 const next=actions.complete(claim,decision,{verifyEvidence:verifyCompletion});
 return {action:'transitioned',entry:next};
 }
 return Object.freeze({advance,acceptEvidence});
}
