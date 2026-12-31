export function bindSupervisionControls({start,stop,feedback,signal,request,refresh}){
 let pending=false;
 for(const [button,command] of [[start,'start'],[stop,'stop']])button.addEventListener('click',async()=>{
 if(signal?.aborted||button.disabled||pending)return;
 pending=true;
 start.disabled=stop.disabled=true;
 try{const result=await request(command);if(signal?.aborted)return;await refresh(result.changed?(command==='start'?'Surveillance démarrée.':'Arrêt demandé. Le cycle engagé peut se terminer.'):'Aucun changement effectué.');}
 catch(e){if(!signal?.aborted){feedback.textContent=e.message==='FORBIDDEN'?'Vous ne disposez pas des droits de pilotage.':'Commande non confirmée. Actualisez avant de réessayer.';feedback.setAttribute('role','alert');}}
 });
}
