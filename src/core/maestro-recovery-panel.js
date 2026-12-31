import {loadRecoveryStatus} from './maestro-recovery-browser.js';
export function mountRecoveryPanel(panel,{session,tenantId,projectId,fetchImpl,signal,runId,onRunId,isDisposed}){
 const doc=panel.ownerDocument;
 const make=(tag,text)=>{const e=doc.createElement(tag);e.textContent=text;return e;};
 const label=make('label','Identifiant du traitement'),input=make('input',''),submit=make('button','Consulter le diagnostic'),result=make('section','');
 input.value=runId;input.setAttribute('aria-label','Identifiant du traitement');submit.type='button';label.append(input);panel.replaceChildren(label,submit,result);
 let query;
 signal.addEventListener('abort',()=>query?.abort(),{once:true});
 input.addEventListener('input',()=>{query?.abort();result.replaceChildren();onRunId(input.value.trim());});
 submit.addEventListener('click',()=>{
  if(isDisposed()||signal.aborted||!session.isAuthenticated())return;
  query?.abort();query=new AbortController();
  const id=input.value.trim();onRunId(id);
  void loadRecoveryStatus({root:result,tenantId,projectId,runId:id,credential:session.credential(),fetchImpl,signal:query.signal});
 });
}
