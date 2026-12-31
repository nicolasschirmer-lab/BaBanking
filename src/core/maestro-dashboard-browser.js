import {requestMaestro} from './maestro-api-client.js';
import {isDashboardResponse} from '../contracts/maestro-api-validation.js';
import {renderMaestroDashboard} from './maestro-dashboard-view.js';
export async function loadMaestroDashboard({root,tenantId,projectId,credential,fetchImpl=globalThis.fetch,signal}){
 const message=(value,role='status')=>{const p=root.ownerDocument.createElement('p');p.textContent=value;p.setAttribute('role',role);root.replaceChildren(p);};
 if(!projectId){message('Sélectionnez un projet pour consulter Maestro.');return;}
 if(!credential||!tenantId){message('Connectez-vous pour accéder à la supervision Maestro.');return;}
 message('Chargement de la supervision Maestro…');
 try{
 const data=await requestMaestro({endpoint:'dashboard',projectId,credential,fetchImpl,signal});
 if(signal?.aborted)return;
 if(!isDashboardResponse(data,{tenantId,projectId}))throw Error('SCOPE');
 renderMaestroDashboard(root,{tenantId,projectId,tasks:data.tasks.map(t=>({...t,tenantId,projectId}))});
 }catch(e){if(!signal?.aborted)message(e.message==='FORBIDDEN'?'Accès à Maestro refusé. Vérifiez vos droits ou reconnectez-vous.':'La supervision Maestro est momentanément indisponible.','alert');}
}
