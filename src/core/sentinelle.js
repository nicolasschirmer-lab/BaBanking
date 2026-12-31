import {validateBacklog,qualify} from './pilotage.js';
import {normalizeQuality} from './quality-records.js';
import {runFrottementCampaign,frottementCaseIds} from './frottement-runner.js';
export function projectDecision(p){
 let q=qualify(p.backlog);
 try{normalizeQuality(p)}catch(e){return {...q,qualified:false,reason:e.message,openAnomalies:0}}
 const openAnomalies=p.anomalies.filter(a=>a.status!=='Clôturée').length;
 return {...q,openAnomalies,qualified:q.qualified&&openAnomalies===0,reason:openAnomalies?openAnomalies+' anomalie(s) non clôturée(s)':q.reason};
}
export function campaignResult(c){
 const total=c.cases.length,passed=c.cases.filter(x=>x.status==='passed').length;
 return {total,passed,qualified:total>0&&passed===total&&(c.kind!=='frottement'||total===20)};
}
export function campaignState(p,kind){
 const c=p.campaigns.filter(x=>x.kind===kind).at(-1);
 if(!c)return 'Non exécutée';
 if(c.revision!==p.qualityRevision)return 'À rejouer (périmètre modifié)';
 if(kind==='frottement'&&p.campaigns.slice(p.campaigns.lastIndexOf(c)+1).some(x=>x.kind==='frottement-cible'&&x.revision===p.qualityRevision&&!campaignResult(x).qualified))return 'À rejouer (régression ciblée détectée)';
 return campaignResult(c).qualified?'Réussie':'En échec / bloquée';
}
export function appendCampaign(p,id,kind,cases,revision){
 if(typeof id!=='string'||!id.trim()||p.campaigns.some(c=>c.id===id)||!cases.length)throw Error('Campagne invalide ou déjà présente.');
 const c={id,projectId:p.id,kind,date:new Date().toISOString(),revision,cases:structuredClone(cases)};
 normalizeQuality({...p,campaigns:[...p.campaigns,c]});p.campaigns.push(c);return c;
}
export function runDocumentaryCampaign(p,id){
 normalizeQuality(p);
 const checks=[];
 const check=(id,expected,actual,ok)=>checks.push({id,expected,actual,status:ok?'passed':'failed'});
 const items=p.backlog,q=projectDecision(p);
 check('DOC-PERIMETRE','Au moins une exigence',items.length,items.length>0);
 let valid=true;try{validateBacklog(items)}catch{valid=false}
 check('DOC-INTEGRITE','Références et dépendances valides',valid,valid);
 check('DOC-ANOMALIES','Aucune anomalie non clôturée',q.openAnomalies,q.openAnomalies===0);
 for(const x of items){
  check('LIV-'+x.ref,'Terminé',x.status,x.status==='Terminé');
  check('REC-'+x.ref,'Réussi avec preuve déclarée',{status:x.test.status,evidence:x.test.evidence},x.test.status==='Réussi'&&!!x.test.evidence.trim());
 }
 return appendCampaign(p,id,'documentaire',checks,p.qualityRevision);
}
export async function runSimulationCampaign(p,id){
 normalizeQuality(p);
 const revision=p.qualityRevision;
 const r=await runFrottementCampaign();
 if(r.cases.length!==20)throw Error('Campagne Frottement incomplète.');
 return appendCampaign(p,id,'frottement',r.cases,revision);
}

export async function runTargetedSimulation(p,id,selection){
 normalizeQuality(p);
 if(!Array.isArray(selection)||!selection.length||selection.some(x=>!frottementCaseIds.includes(x))||new Set(selection).size!==selection.length)throw Error('Sélection de rejeu invalide.');
 const revision=p.qualityRevision;
 const r=await runFrottementCampaign(selection);
 if(r.cases.length!==selection.length||r.cases.some(x=>!selection.includes(x.id)))throw Error('Rejeu incomplet.');
 return appendCampaign(p,id,'frottement-cible',r.cases,revision);
}
