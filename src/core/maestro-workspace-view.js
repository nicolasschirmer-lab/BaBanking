import {renderMaestroLogin} from './maestro-login-view.js';
import {loadMaestroDashboard} from './maestro-dashboard-browser.js';
export function mountMaestroWorkspace(root,{session,requestIdentity,tenantId,projectId,fetchImpl=globalThis.fetch}){
 let disposed=false,controller;
 const doc=root.ownerDocument;
 const make=(tag,text)=>{const e=doc.createElement(tag);e.textContent=text;return e;};
 function render(){
  if(disposed)return;controller?.abort();
  if(!session.isAuthenticated()){renderMaestroLogin(root,{session,requestIdentity,onAuthenticated:render});return;}
  const heading=make('h2','Supervision Maestro'),logout=make('button','Se déconnecter'),refresh=make('button','Actualiser'),status=make('p',''),panel=make('section','');
  logout.type=refresh.type='button';status.setAttribute('role','status');
  root.replaceChildren(heading,logout,refresh,status,panel);
  const load=()=>{controller?.abort();controller=new AbortController();return loadMaestroDashboard({root:panel,tenantId,projectId,credential:session.credential(),fetchImpl,signal:controller.signal});};
  refresh.addEventListener('click',()=>{if(!disposed){if(!session.isAuthenticated())render();else void load();}});
  logout.addEventListener('click',async()=>{if(disposed)return;logout.disabled=true;refresh.disabled=true;controller?.abort();panel.replaceChildren();try{await session.logout();if(!disposed)render();}catch{if(!disposed){render();const warning=make('p','Session locale fermée. Déconnexion serveur non confirmée.');warning.setAttribute('role','alert');root.append(warning);}}});
  void load();
 }
 render();
 return ()=>{disposed=true;controller?.abort();root.replaceChildren();};
}
