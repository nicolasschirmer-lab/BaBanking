import {renderSupervisionView} from './maestro-supervision-view.js';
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
 renderSupervisionView(root,data,{notice,signal,request,refresh});
 }
 message('Chargement de la supervision…');
 try{await refresh();}catch(e){if(!signal?.aborted)message(e.message==='FORBIDDEN'?'Accès à la supervision refusé.':'Supervision momentanément indisponible.','alert');}
}
