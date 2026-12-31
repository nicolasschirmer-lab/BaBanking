import {requestMaestro} from './maestro-api-client.js';
import {isAnomaliesResponse} from '../contracts/maestro-api-validation.js';
import {renderAnomalyList} from './maestro-anomaly-list-view.js';
export async function loadMaestroAnomalies({root,tenantId,projectId,credential,fetchImpl=globalThis.fetch,signal}){
 const message=(value,role='status')=>{const p=root.ownerDocument.createElement('p');p.textContent=value;p.setAttribute('role',role);root.replaceChildren(p);};
 if(!projectId){message('Sélectionnez un projet pour consulter les anomalies.');return;}
 if(!credential||!tenantId){message('Connectez-vous pour accéder aux anomalies.');return;}
 message('Chargement du registre des anomalies…');
 try{
 const data=await requestMaestro({endpoint:'anomalies',projectId,credential,fetchImpl,signal});
 if(signal?.aborted)return;
 if(!isAnomaliesResponse(data,{tenantId,projectId}))throw Error('SCOPE');
 renderAnomalyList(root,{tenantId,projectId,entries:data.entries});
 }catch(e){if(!signal?.aborted)message(e.message==='FORBIDDEN'?'Accès aux anomalies refusé. Vérifiez vos habilitations.':'Le registre des anomalies est momentanément indisponible.','alert');}
}
