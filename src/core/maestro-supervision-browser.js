import {isSupervisionResponse,isSupervisionControlResponse} from '../contracts/maestro-api-validation.js';
export async function loadMaestroSupervision({root,tenantId,projectId,credential,fetchImpl=globalThis.fetch,signal}){
 const doc=root.ownerDocument;
 const make=(tag,text)=>{const e=doc.createElement(tag);e.textContent=text;return e;};
 const message=(text,role='status')=>{const p=make('p',text);p.setAttribute('role',role);root.replaceChildren(p);};
 if(!projectId||!tenantId||!credential){message('Connectez-vous et sélectionnez un projet.');return;}
 const request=async(command)=>{
 const response=await fetchImpl('/api/maestro/supervision'+(command?'/'+command:'')+'?'+new URLSearchParams({projectId}),{method:command?'POST':'GET',headers:{Authorization:'Bearer '+credential},cache:'no-store',redirect:'error',signal});
 if(response.status===401||response.status===403)throw Error('FORBIDDEN');
 if(!response.ok)throw Error('UNAVAILABLE');
 const data=await response.json();
 if(!(command?isSupervisionControlResponse:isSupervisionResponse)(data,{tenantId,projectId}))throw Error('SCOPE');
 return data;
 };
 async function refresh(notice=''){
 const data=await request();if(signal?.aborted)return;
 const heading=make('h3','Maestro Control Center'),state=make('p',data.status.active?'Surveillance active':'Surveillance arrêtée'),journal=make('p',data.status.journalHealthy?'Journal disponible':'Journal indisponible — surveillance bloquée'),frequency=make('p','Intervalle : '+data.status.intervalMs/1000+' s'),feedback=make('p',notice);
 state.setAttribute('role','status');feedback.setAttribute('role','status');
 const start=make('button','Démarrer la surveillance'),stop=make('button','Arrêter la surveillance');
 start.type=stop.type='button';start.disabled=data.status.active||data.status.inFlight||!data.status.journalHealthy;stop.disabled=!data.status.active;
 const history=make('ul','');
 for(const e of data.history){const label=e.state==='completed'?'Cycle terminé — '+e.processed+' anomalies examinées':e.state==='blocked'?'Cycle bloqué':'Cycle en échec';history.append(make('li',String(e.at)+' — '+label));}
 root.replaceChildren(heading,state,journal,frequency,start,stop,feedback,make('h4','Derniers cycles'),history);
 if(data.securityAuditAvailable!==undefined){const audit=make('p',data.securityAuditAvailable?'Journal de sécurité : disponible':'Journal de sécurité : dégradé — traçabilité potentiellement incomplète.');audit.setAttribute('role',data.securityAuditAvailable?'status':'alert');root.append(audit);}
 if(data.agents!==undefined){
 const names={architecte:'Architecte',eclaireur:'Éclaireur',sentinelle:'Sentinelle',maestro:'Maestro'};
 const panel=make('section','');panel.append(make('h4','Supervision des agents'));
 for(const a of data.agents){
 const article=make('article','');article.style.overflowWrap='anywhere';
 article.append(make('h5',names[a.agent]),make('p',a.configured?'Agent configuré — disponibilité non vérifiée':'Agent non configuré'),make('p','Réservées : '+a.reserved+' · Engagées : '+a.claimed+' · Terminées : '+a.completed),make('p','Dernière mission : '+(a.lastMissionAt??'Aucune')));
 panel.append(article);
 }
 root.append(panel);
 if(data.status.telemetryHealthy===false)panel.append(make('p','Télémétrie dégradée — mesures potentiellement incomplètes.'));
 if(data.telemetry!==undefined){
 const metrics=make('section','');metrics.append(make('h4','Performances des communications — historique conservé'));
 for(const m of data.telemetry){
 const item=make('article','');item.style.overflowWrap='anywhere';item.append(make('h5',names[m.agent]),make('p','Communications : '+m.communications+' · Incidents : '+m.errors),make('p','Réussite des communications : '+(m.communicationSuccessRate===null?'Non mesurée':(100*m.communicationSuccessRate).toFixed(1)+' %')),make('p','Temps moyen : '+(m.meanResponseMs===null?'Non mesuré':m.meanResponseMs.toFixed(1)+' ms')),make('p','Dernière communication : '+(m.lastCommunicationAt??'Aucune')));metrics.append(item);
 }root.append(metrics);
 }
 }
 for(const [button,command] of [[start,'start'],[stop,'stop']])button.addEventListener('click',async()=>{
 if(signal?.aborted||button.disabled)return;
 start.disabled=stop.disabled=true;
 try{const result=await request(command);if(signal?.aborted)return;await refresh(result.changed?(command==='start'?'Surveillance démarrée.':'Arrêt demandé. Le cycle engagé peut se terminer.'):'Aucun changement effectué.');}
 catch(e){if(!signal?.aborted){feedback.textContent=e.message==='FORBIDDEN'?'Vous ne disposez pas des droits de pilotage.':'Commande non confirmée. Actualisez avant de réessayer.';feedback.setAttribute('role','alert');}}
 });
 }
 message('Chargement de la supervision…');
 try{await refresh();}catch(e){if(!signal?.aborted)message(e.message==='FORBIDDEN'?'Accès à la supervision refusé.':'Supervision momentanément indisponible.','alert');}
}
