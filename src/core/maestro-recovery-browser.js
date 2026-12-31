import {renderRecoveryStatus} from './maestro-recovery-view.js';
const statuses=new Set(['TERMINAL','READY_FOR_AUTHORIZED_STEP','RECONCILE_WITH_AUTHORIZATION','MANUAL_UNKNOWN_OUTCOME','MANUAL_STALE_CLAIM','MANUAL_RECEIPT_MISMATCH','INVALID']);
export async function loadRecoveryStatus({root,tenantId,projectId,runId,credential,fetchImpl=globalThis.fetch,signal}){
 const message=text=>{const p=root.ownerDocument.createElement('p');p.textContent=text;p.setAttribute('role','status');root.replaceChildren(p);};
 if(signal?.aborted)return;
 if(!tenantId||!projectId||!runId||!credential){message('Sélectionnez un traitement autorisé.');return;}
 message('Chargement du diagnostic de reprise…');
 try{
 const response=await fetchImpl('/api/maestro/recovery?'+new URLSearchParams({projectId,runId}),{headers:{Authorization:'Bearer '+credential},cache:'no-store',redirect:'error',signal});
 if(signal?.aborted)return;
 if(response.status===401||response.status===403){message('Accès au diagnostic refusé.');return;}
 if(!response.ok)throw Error('UNAVAILABLE');
 const data=await response.json();
 if(signal?.aborted)return;
 if(data?.tenantId!==tenantId||data.projectId!==projectId||data.runId!==runId||!statuses.has(data.status))throw Error('INVALID_RESPONSE');
 renderRecoveryStatus(root,data.status);
 }catch{if(!signal?.aborted)message('Diagnostic de reprise indisponible. Ne relancez pas la tâche.');}
}
