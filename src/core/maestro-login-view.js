export function renderMaestroLogin(root,{session,requestIdentity,onAuthenticated}){
 if(!root||typeof session?.login!=='function'||typeof onAuthenticated!=='function')throw Error('INVALID_LOGIN_VIEW');
 const doc=root.ownerDocument;
 const make=(tag,text)=>{const e=doc.createElement(tag);e.textContent=text;return e;};
 const title=make('h2','Votre espace Maestro');
 const intro=make('p','Connectez-vous pour superviser vos projets et vos agents.');
 const status=make('p','');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 const button=make('button','Connexion sécurisée');button.type='button';
 root.replaceChildren(title,intro,button,status);
 if(typeof requestIdentity!=='function'){button.disabled=true;status.textContent='La connexion sécurisée n’est pas encore configurée.';return;}
 button.addEventListener('click',async()=>{
  if(button.disabled)return;button.disabled=true;status.textContent='Connexion en cours…';
  try{
   const assertion=await requestIdentity();
   if(!assertion){status.textContent='Connexion annulée.';return;}
   await session.login(assertion);
   if(!root.contains(button))return;
   status.textContent='Connexion réussie.';await onAuthenticated();
  }catch(e){if(root.contains(button))status.textContent=e?.message==='UNAUTHENTICATED'?'Connexion refusée. Vérifiez vos droits.':'Connexion indisponible. Réessayez dans quelques instants.';}
  finally{button.disabled=false;}
 });
}
