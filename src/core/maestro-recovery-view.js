import {recoveryMessage} from './maestro-recovery-messages.js';
// Host must supply a fresh authorized recoveryStatus result for the selected scope.
export function renderRecoveryStatus(root,status){
 const doc=root.ownerDocument;
 const make=(tag,text)=>{const el=doc.createElement(tag);el.textContent=text;return el;};
 const message=recoveryMessage(status);
 const panel=make('section','');
 panel.setAttribute('aria-label','Diagnostic de reprise');
 panel.setAttribute('role','status');
 panel.setAttribute('aria-live','polite');
 panel.append(make('h3',message.title),make('p',message.action),make('p','Ce diagnostic ne constitue pas une autorisation d’exécution.'));
 root.replaceChildren(panel);
}
