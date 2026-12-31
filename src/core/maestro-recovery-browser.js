import {requestMaestro} from './maestro-api-client.js';
import {isRecoveryStatus} from '../contracts/maestro-recovery-contract.js';
import {renderRecoveryStatus} from './maestro-recovery-view.js';
export async function loadRecoveryStatus({root,tenantId,projectId,runId,credential,fetchImpl=globalThis.fetch,signal}){
 const message=text=>{const p=root.ownerDocument.createElement('p');p.textContent=text;p.setAttribute('role','status');root.replaceChildren(p);};
 if(signal?.aborted)return;
 if(!tenantId||!projectId||!runId||!credential){message('Sélectionnez un traitement autorisé.');return;}
 message('Chargement du diagnostic de reprise…');
 try{
 const data=await requestMaestro({endpoint:'recovery',projectId,runId,credential,fetchImpl,signal});
 if(signal?.aborted)return;
 if(data?.tenantId!==tenantId||data.projectId!==projectId||data.runId!==runId||!isRecoveryStatus(data.status))throw Error('INVALID_RESPONSE');
 renderRecoveryStatus(root,data.status);
 }catch(e){if(!signal?.aborted)message(e.message==='FORBIDDEN'?'Accès au diagnostic refusé.':'Diagnostic de reprise indisponible. Ne relancez pas la tâche.');}
}
