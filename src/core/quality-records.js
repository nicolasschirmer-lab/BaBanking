// Local quality records. State transitions require a project, requirement and fresh replay.
import {isNonEmptyString as txt,isNonNegativeSafeInteger as rev} from './validation-primitives.js';
const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
import {validateAnomalies} from './anomaly-registry.js';
export {touch,afterResult,reportAnomaly,assignAnomaly,markFixed,closeAfterReplay,anomalyDetails,buildAnomalyPortfolio} from './anomaly-registry.js';
export function normalizeQuality(p){
 const revision=p.qualityRevision===undefined?0:p.qualityRevision;
 const anomalies=p.anomalies===undefined?[]:p.anomalies;
 const campaigns=p.campaigns===undefined?[]:p.campaigns;
 if(!rev(revision)||!Array.isArray(anomalies)||!Array.isArray(campaigns))throw Error('Registre qualité invalide.');
 validateAnomalies({...p,qualityRevision:revision,anomalies});
 const priorCampaigns=new Map();
 for(const c of campaigns){
  if(!obj(c)||!txt(c.id)||priorCampaigns.has(c.id)||c.projectId!==p.id||!['documentaire','frottement','frottement-cible','orchestration'].includes(c.kind)||!rev(c.revision)||c.revision>revision||!txt(c.date)||!Number.isFinite(Date.parse(c.date))||!Array.isArray(c.cases)||c.cases.length===0)throw Error('Campagne invalide.');
  const caseIds=new Set();let passedCount=0;
  for(const x of c.cases){if(!obj(x)||!txt(x.id)||caseIds.has(x.id)||!['passed','failed','blocked'].includes(x.status)||!Object.hasOwn(x,'expected')||!Object.hasOwn(x,'actual'))throw Error('Preuve de campagne invalide.');caseIds.add(x.id);if(x.status==='passed')passedCount++;}
  if(c.kind==='frottement'&&(caseIds.size!==20||[...caseIds].some(id=>!/^TC-FROT-(00[1-9]|01[0-9]|020)$/.test(id))))throw Error('Campagne Frottement incomplète.');
  if(c.kind==='frottement-cible'&&([...caseIds].some(id=>!/^TC-FROT-(00[1-9]|01[0-9]|020)$/.test(id))))throw Error('Périmètre ciblé invalide.');
  if(c.kind==='orchestration'){
   if(!caseIds.has('ETAPE-DOC')||[...caseIds].some(id=>!['ETAPE-DOC','ETAPE-FROT'].includes(id)))throw Error('Étapes d’orchestration invalides.');
   for(const stage of c.cases){
    const prior=priorCampaigns.get(stage.actual?.campaignId),target=prior?.campaign;
    if(stage.actual?.campaignId){
     if(!target||target.projectId!==p.id||target.revision!==c.revision||target.kind!==(stage.id==='ETAPE-DOC'?'documentaire':'frottement')||stage.actual.total!==target.cases.length||stage.actual.passed!==prior.passedCount||stage.actual.revision!==target.revision||(stage.status==='passed'&&prior.passedCount!==target.cases.length)||(stage.status==='failed'&&prior.passedCount===target.cases.length))throw Error('Preuve d’orchestration incohérente.');
    }else if(stage.status!=='blocked'||!txt(stage.actual?.error))throw Error('Preuve d’orchestration manquante.');
   }
  }
  priorCampaigns.set(c.id,{campaign:c,passedCount});
 }
 for(const x of p.backlog)if(x.testRevision!==undefined&&(!rev(x.testRevision)||x.testRevision>revision))throw Error('Révision de recette invalide.');
 return {...p,qualityRevision:revision,anomalies,campaigns};
}
