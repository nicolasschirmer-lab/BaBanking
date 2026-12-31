import {buildTaskDashboard} from './maestro-dashboard.js';
export function renderMaestroDashboard(root,context){
 const doc=root.ownerDocument;
 const node=(tag,value)=>{const e=doc.createElement(tag);e.textContent=value;return e;};
 const section=doc.createElement('section');
 section.append(node('h2','Supervision Maestro'));
 try{
 const d=buildTaskDashboard(context);
 const summary=doc.createElement('p');summary.setAttribute('role','status');
 summary.textContent='GO : '+d.counts.GO+' · NO-GO : '+d.counts.NO_GO+' · Indéterminé : '+d.counts.UNDETERMINED;
 section.append(summary);
 if(!d.totalTasks)section.append(node('p','Aucune tâche disponible pour ce projet.'));
 for(const t of d.tasks){
 const article=doc.createElement('article');
 article.append(node('h3',t.agent+' — '+t.key),node('p','État : '+t.state),node('p','Verdict : '+t.quality),node('p','Exécution : '+t.runId));
 if(t.expectedCommit)article.append(node('p','Commit : '+t.expectedCommit));
 if(t.receipt)article.append(node('p','Preuve : '+t.receipt));
 article.style.overflowWrap='anywhere';
 section.append(article);
 }
 }catch{
 const error=node('p','Impossible de restituer les tâches de ce projet. Vérifiez le périmètre et les données.');error.setAttribute('role','alert');section.append(error);
 }
 root.replaceChildren(section);
}
