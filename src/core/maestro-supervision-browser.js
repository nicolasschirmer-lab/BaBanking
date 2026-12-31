import {renderAgentTelemetry} from './maestro-agent-telemetry-view.js';
import {requestMaestro} from './maestro-api-client.js';
import {isSupervisionResponse,isSupervisionControlResponse} from '../contracts/maestro-api-validation.js';
export async function loadMaestroSupervision({root,tenantId,projectId,credential,fetchImpl=globalThis.fetch,signal}){
 const doc=root.ownerDocument;
 const make=(tag,text)=>{const e=doc.createElement(tag);e.textContent=text;return e;};
 const message=(text,role='status')=>{const p=make('p',text);p.setAttribute('role',role);root.replaceChildren(p);};
 if(!projectId||!tenantId||!credential){message('Connectez-vous et sélectionnez un projet.');return;}
 const request=async(command)=>{
 const data=await requestMaestro({endpoint:command?'supervision/'+command:'supervision',projectId,credential,fetchImpl,signal});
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
 renderAgentTelemetry(root,data);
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
