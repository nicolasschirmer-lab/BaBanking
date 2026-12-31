// MAE-002 — deterministic workflow; no external execution.
import {isNonEmptyString as valid} from './validation-primitives.js';
import {selectNextWork} from './maestro-blocker-policy.js';
const rules={
 pending:{start:['maestro','orchestrate','workflow:coordinate','testing']},
 testing:{pass:['eclaireur','test','test:execute','qualification'],fail:['eclaireur','test','test:execute','repair']},
 repair:{fixed:['architecte','repair','code:propose','testing']},
 qualification:{approve:['sentinelle','qualify','qualification:decide','qualified'],reject:['sentinelle','qualify','qualification:decide','repair']}
};
export function createWorkflow({projectId,runId,registry,maxRepairs=3,maxFallbackAttempts=5}){
 if(!valid(projectId)||!valid(runId)||typeof registry?.can!=='function'||!Number.isInteger(maxRepairs)||maxRepairs<0||!Number.isInteger(maxFallbackAttempts)||maxFallbackAttempts<1)throw Error('Configuration invalide.');
 let state='pending',repairs=0;const history=[],seen=new Set(),fallbackSelected=new Set();
 function snapshot(){return structuredClone({projectId,runId,state,repairs,history});}
 function transition({eventId,actor,event,evidence,projectId:targetProject,runId:targetRun}){
  if(targetProject!==projectId||targetRun!==runId||!valid(eventId)||!valid(evidence))throw Error('Contexte ou preuve invalide.');
  if(seen.has(eventId))throw Error('Événement déjà traité.');
  const rule=Object.hasOwn(rules,state)&&Object.hasOwn(rules[state],event)?rules[state][event]:null;
  if(!rule||actor!==rule[0]||!registry.can(actor,rule[1],rule[2]))throw Error('Transition non autorisée.');
  let next=rule[3];
  if(next==='repair'&&repairs>=maxRepairs)next='blocked';
  if(event==='fixed')repairs++;
  history.push({eventId,actor,event,evidence,from:state,to:next});seen.add(eventId);state=next;
  return snapshot();
 }
 function planFallback({actor,eventId,evidence,items,blockers,attempted=[],now,projectId:targetProject,runId:targetRun}){
  if(targetProject!==projectId||targetRun!==runId||state!=='blocked'||actor!=='maestro'||!registry.can(actor,'orchestrate','workflow:coordinate')||!valid(eventId)||!valid(evidence)||seen.has(eventId))throw Error('Bascule non autorisée.');
  if(!Array.isArray(attempted))throw Error('Tentatives invalides.');
  const decision=selectNextWork({items,blockers,attempted:[...fallbackSelected,...attempted],now,maxAttempts:maxFallbackAttempts});
  if(decision.status==='selected')fallbackSelected.add(decision.id);
  history.push({eventId,actor,event:'fallback-planned',evidence,from:state,to:state,decision:structuredClone(decision)});
  seen.add(eventId);
  return structuredClone(decision);
 }
 return Object.freeze({snapshot,transition,planFallback});
}

