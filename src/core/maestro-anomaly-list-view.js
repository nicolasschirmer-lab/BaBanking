import {anomalyMessage} from './maestro-anomaly-messages.js';
import {renderAnomalyTimeline} from './maestro-anomaly-view.js';
export function renderAnomalyList(root,{tenantId,projectId,entries}){
 if(!tenantId||!projectId||!Array.isArray(entries)||entries.some(e=>e.tenantId!==tenantId||e.projectId!==projectId))throw Error('INVALID_ANOMALY_SCOPE');
 const doc=root.ownerDocument;
 const make=(tag,text='')=>{const el=doc.createElement(tag);el.textContent=text;return el;};
 root.replaceChildren(make('h2','Registre des anomalies'));
 const statuses=[['','Tous les statuts'],['open','Ouverte'],['diagnosing','En diagnostic'],['retesting','En recette'],['qualifying','En qualification'],['qualified','Qualifiée'],['closed','Clôturée']];
 const agents=[['','Tous les responsables'],['architecte','Architecte'],['eclaireur','Éclaireur'],['sentinelle','Sentinelle'],['maestro','Maestro']];
 function filter(label,options){const wrapper=make('label',label+' '),select=make('select');select.setAttribute('aria-label',label);for(const [value,name] of options){const option=make('option',name);option.value=value;select.append(option);}wrapper.append(select);root.append(wrapper);return select;}
 const status=filter('Statut',statuses),agent=filter('Responsable',agents),list=make('div'),detail=make('section');
 root.append(list,detail);
 let selected=null;
 function refresh(){
 const visible=entries.filter(e=>(!status.value||e.status===status.value)&&(!agent.value||e.assignee===agent.value));
 list.replaceChildren(make('p',visible.length+' anomalie(s)'));
 detail.replaceChildren();
 if(!visible.some(e=>e.id===selected))selected=null;
 for(const e of visible){
 const message=anomalyMessage(e.code);
 const button=make('button',message.title+' — '+e.code+' — '+(statuses.find(s=>s[0]===e.status)?.[1]??e.status)+' — '+e.occurrences+' occurrence(s)');
 button.type='button';button.style.display='block';button.style.maxWidth='100%';button.style.whiteSpace='normal';button.style.overflowWrap='anywhere';button.setAttribute('aria-pressed',String(selected===e.id));
 button.addEventListener('click',()=>{selected=e.id;refresh();});list.append(button);
 if(selected===e.id){renderAnomalyTimeline(detail,e);detail.append(make('p',message.description),make('p','Action recommandée : '+message.action));}
 }
 if(!visible.length)list.append(make('p','Aucune anomalie correspondant aux filtres.'));
 }
 status.addEventListener('change',refresh);agent.addEventListener('change',refresh);refresh();
}
