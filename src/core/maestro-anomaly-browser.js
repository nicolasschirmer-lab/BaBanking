import {isAnomaliesResponse} from '../contracts/maestro-api-validation.js';
import {renderAnomalyList} from './maestro-anomaly-list-view.js';
export async function loadMaestroAnomalies({root,tenantId,projectId,credential,fetchImpl=globalThis.fetch,signal}){
 const message=(value,role='status')=>{const p=root.ownerDocument.createElement('p');p.textContent=value;p.setAttribute('role',role);root.replaceChildren(p);};
 if(!projectId){message('Sélectionnez un projet pour consulter les anomalies.');return;}
 if(!credential||!tenantId){message('Connectez-vous pour accéder aux anomalies.');return;}
 message('Chargement du registre des anomalies…');
 try{
 const response=await fetchImpl('/api/maestro/anomalies?'+new URLSearchParams({projectId}),{headers:{Authorization:'Bearer '+credential},cache:'no-store',redirect:'error',signal});
 if(signal?.aborted)return;
 if(response.status===401||response.status===403){message('Accès aux anomalies refusé. Vérifiez vos habilitations.','alert');return;}
 if(!response.ok)throw Error('UNAVAILABLE');
 const data=await response.json();
 if(signal?.aborted)return;
 if(!isAnomaliesResponse(data,{tenantId,projectId}))throw Error('SCOPE');
 renderAnomalyList(root,{tenantId,projectId,entries:data.entries});
 }catch{if(!signal?.aborted)message('Le registre des anomalies est momentanément indisponible.','alert');}
}
