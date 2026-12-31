// Local quality records. State transitions require a project, requirement and fresh replay.
import {isNonEmptyString as txt,isNonNegativeSafeInteger as rev} from './validation-primitives.js';
const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const states=['Ouverte','À rejouer','Clôturée'];
export function normalizeQuality(p){
 const revision=p.qualityRevision===undefined?0:p.qualityRevision;
 const anomalies=p.anomalies===undefined?[]:p.anomalies;
 const campaigns=p.campaigns===undefined?[]:p.campaigns;
 if(!rev(revision)||!Array.isArray(anomalies)||!Array.isArray(campaigns))throw Error('Registre qualité invalide.');
 const refs=new Set(p.backlog.map(x=>x.ref)),ids=new Set();
 for(const a of anomalies){
  if(!obj(a)||!txt(a.id)||ids.has(a.id)||!refs.has(a.ref)||!txt(a.title)||!['P1','P2','P3'].includes(a.priority)||!states.includes(a.status)||typeof a.correction!=='string'||typeof a.replayEvidence!=='string'||!(a.fixedAt===null||rev(a.fixedAt)&&a.fixedAt<=revision)||((a.status!=='Ouverte')&&(!txt(a.correction)||a.fixedAt===null))||(a.status==='Clôturée'&&!txt(a.replayEvidence)))throw Error('Anomalie invalide ou référence orpheline.');
  ids.add(a.id);
 }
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
export function touch(p){
 const n=(p.qualityRevision??0)+1;
 if(!rev(n))throw Error('Révision invalide.');
 p.qualityRevision=n;return n;
}
export function afterResult(p,ref,testStatus){
 p.anomalies??=[];
 if(!['Échec','Bloqué'].includes(testStatus))return;
 const id='AUTO-'+ref;
 const current=p.anomalies.find(a=>a.id===id);
 if(!current)p.anomalies.push({id,ref,title:'Recette '+testStatus+' — '+ref,priority:'P1',status:'Ouverte',correction:'',fixedAt:null,replayEvidence:''});
 for(const a of p.anomalies.filter(a=>a.ref===ref&&a.status==='Clôturée'))Object.assign(a,{status:'Ouverte',correction:'',fixedAt:null,replayEvidence:''});
 // A failed replay invalidates the proposed fix; it must be corrected again.
 for(const a of p.anomalies.filter(a=>a.ref===ref&&a.status==='À rejouer'))Object.assign(a,{status:'Ouverte',correction:'',fixedAt:null,replayEvidence:''});
}
export function reportAnomaly(p,input){
 if(!p.backlog.some(x=>x.ref===input.ref)||!txt(input.id)||input.id.startsWith('AUTO-')||!txt(input.title)||!['P1','P2','P3'].includes(input.priority)||p.anomalies.some(a=>a.id===input.id))throw Error('Anomalie invalide ou déjà présente.');
 touch(p);p.anomalies.push({id:input.id,ref:input.ref,title:input.title,priority:input.priority,status:'Ouverte',correction:'',fixedAt:null,replayEvidence:''});
}
export function markFixed(p,id,correction){
 const a=p.anomalies.find(x=>x.id===id);
 if(!a||a.status!=='Ouverte'||!txt(correction))throw Error('Anomalie ouverte et correction requises.');
 const fixedAt=touch(p);Object.assign(a,{status:'À rejouer',correction:correction.trim(),fixedAt,replayEvidence:''});
}
export function closeAfterReplay(p,id){
 const a=p.anomalies.find(x=>x.id===id);
 if(!a||a.status!=='À rejouer')throw Error('Anomalie à rejouer requise.');
 const x=p.backlog.find(x=>x.ref===a.ref);
 if(!x||x.test.status!=='Réussi'||!txt(x.test.evidence)||!(x.testRevision>a.fixedAt))throw Error('Nouveau résultat réussi avec preuve après correction obligatoire.');
 touch(p);Object.assign(a,{status:'Clôturée',replayEvidence:x.test.evidence});
}

