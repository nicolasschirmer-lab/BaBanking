import {loadRecoveryStatus} from './maestro-recovery-browser.js';
import {loadMaestroSupervision} from './maestro-supervision-browser.js';
import {renderMaestroLogin} from './maestro-login-view.js';
import {loadMaestroDashboard} from './maestro-dashboard-browser.js';
import {loadMaestroAnomalies} from './maestro-anomaly-browser.js';
export function mountMaestroWorkspace(root,{session,requestIdentity,tenantId,projectId,fetchImpl=globalThis.fetch}){
 let disposed=false,controller,active='tasks',runId='';
 const doc=root.ownerDocument;
 const make=(tag,text)=>{const e=doc.createElement(tag);e.textContent=text;return e;};
 function render(){
  if(disposed)return;controller?.abort();
  if(!session.isAuthenticated()){renderMaestroLogin(root,{session,requestIdentity,onAuthenticated:render});return;}
  const heading=make('h2','Supervision Maestro'),logout=make('button','Se déconnecter'),refresh=make('button','Actualiser'),status=make('p',''),panel=make('section','');
  const tasks=make('button','Tâches'),anomalies=make('button','Anomalies'),supervision=make('button','Pilotage'),recovery=make('button','Reprise');
  logout.type=refresh.type=tasks.type=anomalies.type=supervision.type=recovery.type='button';status.setAttribute('role','status');
  root.replaceChildren(heading,logout,refresh,tasks,anomalies,supervision,recovery,status,panel);
  const load=()=>{controller?.abort();controller=new AbortController();tasks.setAttribute('aria-pressed',String(active==='tasks'));anomalies.setAttribute('aria-pressed',String(active==='anomalies'));supervision.setAttribute('aria-pressed',String(active==='supervision'));recovery.setAttribute('aria-pressed',String(active==='recovery'));if(active==='recovery'){const label=make('label','Identifiant du traitement'),input=make('input',''),submit=make('button','Consulter le diagnostic'),result=make('section','');input.value=runId;input.setAttribute('aria-label','Identifiant du traitement');submit.type='button';label.append(input);panel.replaceChildren(label,submit,result);const tabSignal=controller.signal;let query;tabSignal.addEventListener('abort',()=>query?.abort(),{once:true});submit.addEventListener('click',()=>{if(disposed||tabSignal.aborted||!session.isAuthenticated())return;query?.abort();query=new AbortController();runId=input.value.trim();void loadRecoveryStatus({root:result,tenantId,projectId,runId,credential:session.credential(),fetchImpl,signal:query.signal});});return;}return (active==='tasks'?loadMaestroDashboard:active==='anomalies'?loadMaestroAnomalies:loadMaestroSupervision)({root:panel,tenantId,projectId,credential:session.credential(),fetchImpl,signal:controller.signal});};
  for(const [button,tab] of [[tasks,'tasks'],[anomalies,'anomalies'],[supervision,'supervision'],[recovery,'recovery']])button.addEventListener('click',()=>{if(disposed)return;if(!session.isAuthenticated()){render();return;}active=tab;void load();});
  refresh.addEventListener('click',()=>{if(!disposed){if(!session.isAuthenticated())render();else void load();}});
  logout.addEventListener('click',async()=>{if(disposed)return;logout.disabled=true;refresh.disabled=true;tasks.disabled=true;anomalies.disabled=true;supervision.disabled=true;recovery.disabled=true;active='tasks';runId='';controller?.abort();panel.replaceChildren();try{await session.logout();if(!disposed)render();}catch{if(!disposed){render();const warning=make('p','Session locale fermée. Déconnexion serveur non confirmée.');warning.setAttribute('role','alert');root.append(warning);}}});
  void load();
 }
 render();
 return ()=>{disposed=true;controller?.abort();root.replaceChildren();};
}
