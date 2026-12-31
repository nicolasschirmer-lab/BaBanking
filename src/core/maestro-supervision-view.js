import {bindSupervisionControls} from './maestro-supervision-controls.js';
import {renderSupervisionJournal} from './maestro-supervision-journal-view.js';
import {renderAgentTelemetry} from './maestro-agent-telemetry-view.js';
export function renderSupervisionView(root,data,{notice='',signal,request,refresh}){
 const make=(tag,text)=>{const e=root.ownerDocument.createElement(tag);e.textContent=text;return e;};
 const heading=make('h3','Maestro Control Center'),state=make('p',data.status.active?'Surveillance active':'Surveillance arrêtée'),journal=make('p',data.status.journalHealthy?'Journal disponible':'Journal indisponible — surveillance bloquée'),frequency=make('p','Intervalle : '+data.status.intervalMs/1000+' s'),feedback=make('p',notice);
 state.setAttribute('role','status');feedback.setAttribute('role','status');
 const start=make('button','Démarrer la surveillance'),stop=make('button','Arrêter la surveillance');
 start.type=stop.type='button';start.disabled=data.status.active||data.status.inFlight||!data.status.journalHealthy;stop.disabled=!data.status.active;
 root.replaceChildren(heading,state,journal,frequency,start,stop,feedback);
 renderSupervisionJournal(root,data);
 renderAgentTelemetry(root,data);
 bindSupervisionControls({start,stop,feedback,signal,request,refresh});
}
