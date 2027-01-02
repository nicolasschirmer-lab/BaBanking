import {renderCentralBacklog} from './portfolio-ui.js';
import {renderAnomalyOverview,renderAnomalyTracking} from './anomaly-ui.js';
import {orchestrate,qualityJournal} from './src/core/orchestrator.js';
import {frottementCaseIds} from './src/core/frottement-runner.js';
import {reportAnomaly,markFixed,closeAfterReplay} from './src/core/quality-records.js';
import {projectDecision,campaignState,campaignResult,runDocumentaryCampaign,runSimulationCampaign,runTargetedSimulation} from './src/core/sentinelle.js';
import {addItem,updateItem,createArcanaPilot,statuses,results,priorities} from './src/core/pilotage.js';
const el=(tag,txt)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;return n};
function button(txt,fn){const n=el('button',txt);n.type='button';n.onclick=fn;return n}
function field(parent,label,name,opts,value=''){
 const l=el('label',label),n=el(opts?'select':'input');n.name=name;
 if(opts)for(const o of opts)n.add(new Option(o,o));
 n.value=value;l.append(n);parent.append(l);return n;
}
export function renderPilotage(host,db,project,commit,selectProject,newId){
 const note=el('p','Qualification documentaire locale : résultats déclarés manuellement, sans preuve indépendante ni autorisation de mise en production.');
 host.append(note);
 const dashboard=el('div');dashboard.className='pilot-dashboard';
 dashboard.append(el('h3','Tous les projets'));
 if(!db.projects.length)dashboard.append(el('p','Aucun projet enregistré.'));
 for(const p of db.projects){
  const q=projectDecision(p),card=el('article');
  card.className='pilot-card';card.append(el('h4',p.name),el('p',q.done+' / '+q.total+' exigences terminées · '+q.passed+' / '+q.total+' tests réussis'),el('p',(q.qualified?'GO documentaire':'NO GO')+' — '+q.reason));
  card.append(el('p','Anomalies ouvertes : '+q.openAnomalies+' · Campagne documentaire : '+campaignState(p,'documentaire')));
  const open=button('Ouvrir '+p.name,()=>selectProject(p.id));open.disabled=project?.id===p.id;card.append(open);dashboard.append(card);
 }
 host.append(dashboard);
 renderAnomalyOverview(host,db,selectProject);
 const feedback=el('p');feedback.setAttribute('role','status');host.append(feedback);
 const safe=fn=>{try{fn()}catch(e){feedback.textContent=e.message}};
 const pilot=button('Créer le pilote ARCANA Quiz',()=>safe(()=>{createArcanaPilot(db,newId());commit(true)}));pilot.disabled=db.projects.some(p=>p.pilot==='ARCANA-QUIZ-001');host.append(pilot);
 if(!project){host.append(el('p','Sélectionnez un projet pour gérer son backlog.'));return}
 renderCentralBacklog(host,project);
 host.append(el('h3','Backlog — '+project.name));
 const form=el('form');form.className='pilot-card';
 const ref=field(form,'Référence','ref',null);ref.required=true;
 const title=field(form,'User story / exigence','title',null);title.required=true;
 const criteria=field(form,'Critère d’acceptation','criteria',null);criteria.required=true;
 const priority=field(form,'Priorité','priority',priorities,'P1');
 const deps=field(form,'Dépendances (références séparées par une virgule)','dependsOn',null);
 const submit=el('button','Ajouter l’exigence');submit.type='submit';form.append(submit);
 form.onsubmit=e=>{e.preventDefault();safe(()=>{addItem(db,project.id,{ref:ref.value.trim(),title:title.value.trim(),criteria:criteria.value.trim(),priority:priority.value,dependsOn:deps.value.split(',').map(s=>s.trim()).filter(Boolean)});commit()})};
 host.append(form);
 for(const x of project.backlog){
  const f=el('form');f.className='pilot-card';f.dataset.ref=x.ref;
  f.append(el('h4',x.ref+' — '+x.title),el('p',x.priority+' · Critère : '+x.criteria),el('p','Dépendances : '+(x.dependsOn.join(', ')||'Aucune')));
  const state=field(f,'Statut exigence','status',statuses,x.status),result=field(f,'Résultat du test','testStatus',results,x.test.status),evidence=field(f,'Preuve / résultat constaté','evidence',null,x.test.evidence);
  const b=el('button','Enregistrer le résultat');b.type='submit';f.append(b);
  f.onsubmit=e=>{e.preventDefault();safe(()=>{updateItem(db,project.id,x.ref,state.value,result.value,evidence.value.trim());commit()})};host.append(f);
 }
 renderQuality(host,project,commit,newId,feedback);
 renderOrchestrator(host,project,commit,newId,feedback);
}
function renderQuality(host,p,commit,newId,feedback){
 const safe=fn=>{try{fn()}catch(e){feedback.textContent=e.message}};
 const anomalies=el('section');anomalies.className='pilot-card';anomalies.append(el('h3','Registre des anomalies — '+p.name));
 if(p.backlog.length){
  const form=el('form');form.className='pilot-card';
  const ref=field(form,'Exigence concernée','anomalyRef',p.backlog.map(x=>x.ref),p.backlog[0].ref);
  const title=field(form,'Description de l’anomalie','anomalyTitle',null);title.required=true;
  const priority=field(form,'Sévérité','anomalyPriority',priorities,'P1');
  const submit=el('button','Déclarer une anomalie');submit.type='submit';form.append(submit);
  form.onsubmit=e=>{e.preventDefault();safe(()=>{reportAnomaly(p,{id:newId(),ref:ref.value,title:title.value.trim(),priority:priority.value});commit()})};anomalies.append(form);
 }
 if(!p.anomalies.length)anomalies.append(el('p','Aucune anomalie enregistrée.'));
 for(const a of p.anomalies){
  const card=el('article');card.className='pilot-card';card.dataset.anomaly=a.id;
  card.append(el('h4',a.ref+' — '+a.title),el('p',a.priority+' · '+a.status));
  renderAnomalyTracking(card,p,a,commit,safe);
  if(a.correction)card.append(el('p','Correction : '+a.correction));
  if(a.replayEvidence)card.append(el('p','Preuve de rejeu déclarée : '+a.replayEvidence));
  if(a.status==='Ouverte'){
   const correction=field(card,'Correction réalisée','correction',null);
   card.append(button('Marquer corrigée',()=>safe(()=>{markFixed(p,a.id,correction.value);commit()})));
  }else if(a.status==='À rejouer')card.append(button('Clôturer après rejeu',()=>safe(()=>{closeAfterReplay(p,a.id);commit()})));
  anomalies.append(card);
 }
 host.append(anomalies);
 const campaigns=el('section');campaigns.className='pilot-card';campaigns.append(el('h3','Campagnes et preuves'),
  el('p','La campagne documentaire contrôle le périmètre, les résultats déclarés et les anomalies. Elle ne teste pas le logiciel métier. La campagne Frottement exécute 20 simulations bancaires illustratives, sans modifier la qualification documentaire.'));
 campaigns.append(el('p','Documentaire : '+campaignState(p,'documentaire')),button('Exécuter la campagne documentaire',()=>safe(()=>{runDocumentaryCampaign(p,newId());commit()})));
 const sim=button('Exécuter les simulations Frottement',async()=>{sim.disabled=true;try{await runSimulationCampaign(p,newId());commit()}catch(e){feedback.textContent=e.message;sim.disabled=false}});
 campaigns.append(el('p','Frottement : '+campaignState(p,'frottement')),sim);
 if(!p.campaigns.length)campaigns.append(el('p','Aucune campagne exécutée.'));
 for(const c of [...p.campaigns].reverse()){
  const d=el('details');d.className='pilot-card';d.dataset.campaign=c.kind;
  const r=campaignResult(c);d.append(el('summary',c.kind+' · '+r.passed+'/'+r.total+' · '+c.date+(c.revision!==p.qualityRevision?' · historique / à rejouer':'')));
  for(const x of c.cases)d.append(el('p',x.id+' — '+x.status+' | attendu : '+JSON.stringify(x.expected)+' | obtenu : '+JSON.stringify(x.actual)+(x.error?' | erreur : '+x.error:'')));
  campaigns.append(d);
 }
 host.append(campaigns);

}

function renderOrchestrator(host,p,commit,newId,feedback){
 const section=el('section');section.className='pilot-card';section.append(el('h3','Orchestrateur Sentinelle'),
 el('p','Exécution enchaînée sur demande ; aucune tâche en arrière-plan, correction automatique ou mise en production.'));
 const run=async(btn,fn)=>{btn.disabled=true;try{await fn();commit()}catch(e){feedback.textContent=e.message;btn.disabled=false}};
 const doc=button('Orchestrer les contrôles documentaires',()=>run(doc,()=>orchestrate(p,newId(),false)));
 const full=button('Orchestrer documentaire et Frottement',()=>run(full,()=>orchestrate(p,newId(),true)));
 section.append(doc,full,el('p','Dernière orchestration : '+campaignState(p,'orchestration')));
 const journal=qualityJournal(p);
 const options=[...frottementCaseIds];const target=field(section,'Cas Frottement à rejouer','targetCase',options,journal.debt.find(d=>d.status==='À investiguer')?.caseId??options[0]);
 const replay=button('Rejouer le cas sélectionné',()=>run(replay,()=>runTargetedSimulation(p,newId(),[target.value])));
 section.append(replay,el('p','Un rejeu ciblé réussi ne qualifie pas la campagne complète.'));
 const log=el('div');log.dataset.qualityJournal='true';log.append(el('h3','Journal des régressions'));
 if(!journal.events.length)log.append(el('p','Aucune transition de résultat détectée.'));
 for(const e of [...journal.events].reverse())log.append(el('p',e.type+' · '+e.domain+' · '+e.caseId+' · '+e.date+' · '+e.from+' → '+e.to));
 section.append(log);
 const debt=el('div');debt.dataset.technicalDebt='true';debt.append(el('h3','Dette technique et pistes de correction'));
 const open=journal.debt.filter(d=>d.status==='À investiguer').length;
 debt.append(el('p',open+' écart(s) de simulation à investiguer ; '+journal.debt.length+' cas historisé(s).'));
 for(const d of journal.debt){const c=el('article');c.className='pilot-card';c.append(el('h4',d.caseId+' — '+d.status+(d.stale?' (historique)':'')),el('p',d.suggestion),el('p','Dernière preuve : '+d.last));debt.append(c)}
 for(const d of journal.documentaryFailures)debt.append(el('p','Écart documentaire '+d.caseId+' : '+d.suggestion));
 debt.append(el('p','Dette d’architecture connue (audit de l’incrément 01) : convergence des modules historiques avec le stockage actif ; à traiter séparément.'));
 section.append(debt);host.append(section);
}

