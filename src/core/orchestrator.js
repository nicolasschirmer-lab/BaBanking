import {normalizeQuality} from './quality-records.js';
import {runDocumentaryCampaign,runSimulationCampaign,appendCampaign,campaignResult} from './sentinelle.js';
// Orchestration déterministe déclenchée par l'utilisateur. Aucune exécution de code fourni par l'utilisateur.
export async function orchestrate(p,id,includeFrottement=false){
 normalizeQuality(p);
 if(typeof id!=='string'||!id.trim()||typeof includeFrottement!=='boolean'||[id,id+'-DOC',id+'-FROT'].some(k=>p.campaigns.some(c=>c.id===k)))throw Error('Orchestration invalide ou dupliquée.');
 const revision=p.qualityRevision, stages=[];
 async function run(stage,execute){
  try{
   if(p.qualityRevision!==revision)throw Error('Périmètre modifié durant l’orchestration.');
   const c=await execute(),r=campaignResult(c);
   stages.push({id:stage,expected:'Campagne réussie sur la révision initiale',actual:{campaignId:c.id,total:r.total,passed:r.passed,revision:c.revision},status:c.revision!==revision||p.qualityRevision!==revision?'blocked':r.qualified?'passed':'failed'});
  }catch(e){stages.push({id:stage,expected:'Campagne exécutée',actual:{error:String(e)},status:'blocked'})}
 }
 await run('ETAPE-DOC',()=>runDocumentaryCampaign(p,id+'-DOC'));
 if(includeFrottement)await run('ETAPE-FROT',()=>runSimulationCampaign(p,id+'-FROT'));
 // A change concurrent with the last stage invalidates the combined outcome.
 if(p.qualityRevision!==revision)for(const step of stages)if(step.status==='passed')step.status='blocked';
 return appendCampaign(p,id,'orchestration',stages,revision);
}
function suggestion(id){
 if(/^TC-FROT-(009|012|020)$/.test(id))return 'Examiner idempotence, annulation et sérialisation des événements ; écrire un test de non-régression avant correction.';
 if(id==='TC-FROT-015')return 'Examiner les dates de validité et la sélection de politique ; vérifier les bornes inclusives/exclusives.';
 if(id.startsWith('TC-FROT-'))return 'Comparer les entrées, la règle de décision et la précision monétaire au résultat attendu ; ne pas modifier la valeur attendue sans validation métier.';
 if(id==='DOC-ANOMALIES')return 'Traiter les anomalies et enregistrer les résultats de rejeu.';
 if(id==='DOC-PERIMETRE'||id==='DOC-INTEGRITE')return 'Vérifier le périmètre et les références du backlog.';
 return 'Vérifier le statut, le critère et la preuve déclarée ; ne pas modifier automatiquement les données métier.';
}
export function qualityJournal(p){
 normalizeQuality(p);
 const latest=new Map(),events=[],debt=new Map();
 for(const c of p.campaigns){
  if(c.kind==='orchestration')continue; // résumé, pas de double comptage
  const domain=c.kind==='documentaire'?'documentaire':'frottement';
  for(const x of c.cases){
   const key=domain+':'+x.id,prior=latest.get(key);
   if(prior?.status==='passed'&&x.status!=='passed')events.push({type:'régression',domain,caseId:x.id,from:prior.campaignId,to:c.id,date:c.date});
   if(prior&&prior.status!=='passed'&&x.status==='passed')events.push({type:'rejeu réussi',domain,caseId:x.id,from:prior.campaignId,to:c.id,date:c.date});
   if(domain==='frottement'&&x.status!=='passed'){
    const d=debt.get(key);
    debt.set(key,{caseId:x.id,first:d?.first??c.id,last:c.id,status:'À investiguer',suggestion:suggestion(x.id),expected:x.expected,actual:x.actual,revision:c.revision,replay:null});
   }else if(domain==='frottement'&&debt.has(key)){
    const d=debt.get(key);debt.set(key,{...d,status:'Rejeu réussi',last:c.id,replay:c.id,revision:c.revision});
   }
   latest.set(key,{status:x.status,campaignId:c.id});
  }
 }
 return {events,debt:[...debt.values()].map(d=>({...d,stale:d.revision!==p.qualityRevision})),documentaryFailures:[...latest].filter(([key,x])=>key.startsWith('documentaire:')&&x.status!=='passed').map(([key,x])=>({caseId:key.slice(13),campaignId:x.campaignId,suggestion:suggestion(key.slice(13))}))};
}
