import {buildAnomalyPortfolio,anomalyAssignees,anomalyDetails,assignAnomaly} from './src/core/anomaly-registry.js';
const labels={architecte:'Architecte',eclaireur:'Éclaireur',sentinelle:'Sentinelle',maestro:'Maestro',regula:'Regula'};
export const anomalyOwnerLabel=id=>labels[id]??'Non affectée';
const el=(doc,tag,text)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
function select(doc,parent,label,values,selected){
 const l=el(doc,'label',label),n=el(doc,'select');
 for(const [value,title] of values){const o=el(doc,'option',title);o.value=value;n.append(o);}
 n.value=selected;l.append(n);parent.append(l);return n;
}
export function renderAnomalyOverview(host,db,selectProject,{document:doc=globalThis.document,asOfMs=Date.now()}={}){
 const section=el(doc,'section');section.className='pilot-card';section.dataset.anomalyOverview='true';
 section.append(el(doc,'h3','Suivi transversal des anomalies'));
 let view;
 try{view=buildAnomalyPortfolio(db.projects,asOfMs);}catch(e){section.append(el(doc,'p','Synthèse indisponible : '+e.message));host.append(section);return;}
 const c=view.counts;
 section.append(el(doc,'p',c.open+' non clôturée(s) · '+c.awaitingReplay+' à rejouer · '+c.criticalOpen+' P1 ouvertes · '+c.unassignedOpen+' non affectée(s)'));
 section.append(el(doc,'p',c.closed+' clôturée(s) · '+c.reopenedObserved+' réouverture(s) observée(s) · plus ancienne ouverte datée : '+(c.oldestOpenDays===null?'inconnue':c.oldestOpenDays+' j')+' · '+c.unknownOpenAge+' ancienneté(s) inconnue(s)'));
 const filters=el(doc,'div');section.append(filters);
 const p=select(doc,filters,'Projet',[['','Tous les projets'],...view.projects.map(x=>[x.projectId,x.name])],'');
 const s=select(doc,filters,'Statut',[['open','Non clôturées'],['all','Tous les statuts'],['Ouverte','Ouvertes'],['À rejouer','À rejouer'],['Clôturée','Clôturées']],'open');
 const priority=select(doc,filters,'Priorité',[['','Toutes'],...['P1','P2','P3'].map(x=>[x,x])],'');
 const owner=select(doc,filters,'Affectation',[['','Toutes'],['none','Non affectées'],...anomalyAssignees.map(x=>[x,anomalyOwnerLabel(x)])],'');
 const results=el(doc,'div');results.dataset.anomalyRows='true';section.append(results);
 const refresh=()=>{
  results.replaceChildren();
  const rows=view.rows.filter(r=>(!p.value||p.value===r.projectId)&&(s.value==='all'||(s.value==='open'?r.status!=='Clôturée':s.value===r.status))&&(!priority.value||priority.value===r.priority)&&(!owner.value||(owner.value==='none'?r.assignee===null:owner.value===r.assignee)));
  // Show critical open anomalies first without changing the saved data.
  rows.sort((a,b)=>a.priority.localeCompare(b.priority)||(b.ageDays??-1)-(a.ageDays??-1)||a.projectName.localeCompare(b.projectName));
  results.append(el(doc,'p',rows.length+' anomalie(s) affichée(s).'));
  for(const r of rows){
   const card=el(doc,'article');card.className='pilot-card';card.dataset.anomalySummary=r.id;
   card.append(el(doc,'h4',r.projectName+' — '+r.ref),el(doc,'p',r.title),el(doc,'p',r.priority+' · '+r.status+' · '+anomalyOwnerLabel(r.assignee)+' · '+(r.status==='Clôturée'?'clôturée':r.ageDays===null?'ancienneté inconnue':r.ageDays+' j')+' · '+r.reopenedObserved+' réouverture(s) observée(s)'));
   const button=el(doc,'button','Ouvrir le projet');button.type='button';button.onclick=()=>selectProject(r.projectId);card.append(button);results.append(card);
  }
 };
 for(const x of [p,s,priority,owner])x.onchange=refresh;
 refresh();host.append(section);
}
const eventLabel={baseline:'État repris sans date historique',declared:'Déclaration',detected:'Détection automatique',failure:'Échec répété',assigned:'Affectation modifiée',corrected:'Correction déclarée',closed:'Clôture après rejeu',reopened:'Réouverture'};
export function renderAnomalyTracking(card,p,a,commit,safe,{document:doc=globalThis.document,asOfMs=Date.now()}={}){
 const d=anomalyDetails(a,asOfMs);
 card.append(el(doc,'p','Affectation : '+anomalyOwnerLabel(d.assignee)+' · '+(a.status==='Clôturée'?'clôturée':d.ageDays===null?'ancienneté inconnue':d.ageDays+' j')+' · '+d.reopenedObserved+' réouverture(s) observée(s)'));
 if(!d.historyComplete)card.append(el(doc,'p','Historique antérieur non disponible.'));
 if(a.status!=='Clôturée'){
  const owner=select(doc,card,'Agent responsable',[['','Non affectée'],...anomalyAssignees.map(x=>[x,anomalyOwnerLabel(x)])],d.assignee??'');
  const save=el(doc,'button','Enregistrer l’affectation');save.type='button';save.onclick=()=>safe(()=>{assignAnomaly(p,a.id,owner.value||null);commit();});card.append(save);
 }
 const history=el(doc,'details');history.append(el(doc,'summary','Historique des actions ('+d.events.length+')'));
 if(!d.events.length)history.append(el(doc,'p','Aucune action historisée avant cet incrément.'));
 for(const e of [...d.events].reverse()){
  history.append(el(doc,'p',(e.at??'Date inconnue')+' · '+(eventLabel[e.action]??e.action)+' · '+(e.actor??'acteur inconnu')+' · '+e.state.status+' · '+anomalyOwnerLabel(e.state.assignee)+(e.failureStatus?' · '+e.failureStatus:'')));
  if(e.state.correction)history.append(el(doc,'p','Correction : '+e.state.correction));
  if(e.state.replayEvidence)history.append(el(doc,'p','Preuve déclarée : '+e.state.replayEvidence));
 }
 card.append(history);
}
