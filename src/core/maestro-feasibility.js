// MAE-011 — evidence-based, provisional feasibility rubric.
import {isNonEmptyString as valid} from './validation-primitives.js';
export const weights=Object.freeze({architecture:20,skills:15,debt:15,coverage:20,dependencies:15,resources:15});
export function assessFeasibility({projectId,criteria,blockers,assessedAt}){
 if(!valid(projectId)||!criteria||!Array.isArray(blockers)||!valid(assessedAt)||!Number.isFinite(Date.parse(assessedAt)))throw Error('Évaluation invalide.');
 if(blockers.some(b=>!b||!valid(b.id)||!valid(b.evidenceRef)||!['critical','major','minor'].includes(b.severity)))throw Error('Blocage invalide.');
 let weighted=0,known=0;const missing=[];
 for(const [key,weight] of Object.entries(weights)){
  const c=criteria[key];
  if(c==null){missing.push(key);continue;}
  if(!Number.isFinite(c.score)||c.score<0||c.score>100||!valid(c.evidenceRef))throw Error('Critère invalide.');
  weighted+=c.score*weight;known+=weight;
 }
 const critical=blockers.some(b=>b.severity==='critical');
 const score=known===100?Math.round(weighted/100):null;
 return {projectId,assessedAt,score,evidenceCoverage:known,missing,critical,status:critical?'blocked':score===null?'insufficient_evidence':score>=80?'favorable':score>=60?'conditional':'at_risk',rubricVersion:1};
}

