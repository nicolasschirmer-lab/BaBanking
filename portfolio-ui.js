import {portfolioRegistry} from './data/portfolio-registry.js';
import {portfolioView,associateProject,createRegisteredProject,localRegistryId,validateRegistry} from './src/core/portfolio-registry.js';
const el=(tag,txt)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;return n};
function button(txt,fn){const n=el('button',txt);n.type='button';n.onclick=fn;return n}
function sourceLink(url,label='Source GitHub'){const a=el('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a}
function showItems(host,p){
 if(!p.items.length){host.append(el('p','Backlog à consolider : aucun élément vérifié dans cet instantané.'));return;}
 const list=el('div');list.className='portfolio-items';
 for(const item of p.items){
  const article=el('article');article.className='pilot-card';article.dataset.centralRef=item.ref;
  article.append(el('h4',item.ref+' — '+item.title),el('p',(item.priority??'Priorité non documentée')+' · '+item.status+(item.roadmapLabel?' · '+item.roadmapLabel:'')),sourceLink(item.source,'Source de l’élément'));if(item.criteria)article.append(el('p','Critère source : '+item.criteria));list.append(article);
 }
 host.append(list);
}
export function renderCentralBacklog(host,project){
 if(!project)return;
 try{validateRegistry(portfolioRegistry)}catch(e){const n=el('p',e.message);n.setAttribute('role','alert');host.append(n);return;}
 const id=localRegistryId(project);if(!id)return;
 const p=portfolioRegistry.projects.find(x=>x.id===id);if(!p)return;
 const section=el('details');section.className='pilot-card';section.dataset.centralBacklog=id;
 section.append(el('summary','Backlog source — '+p.items.length+' éléments documentés'),el('p','Instantané central en lecture seule du '+portfolioRegistry.observedOn+'. Les statuts ci-dessous ne sont pas des résultats de recette locaux.'));
 if(p.source)section.append(sourceLink(p.source,'Source projet'));
 showItems(section,p);host.append(section);
}
export function renderPortfolio(host,db,apply,open,newId){
 let rows;
 try{rows=portfolioView(db,portfolioRegistry);}catch(e){const p=el('p',e.message);p.setAttribute('role','alert');host.append(p);return;}
 const total=rows.reduce((n,p)=>n+p.items.length,0);
 host.append(el('p',rows.length+' projets référencés · '+total+' éléments documentés · instantané du '+portfolioRegistry.observedOn+' (révision '+portfolioRegistry.revision+')'),el('p','Backlogs des sources GitHub en lecture seule. La qualification Sentinelle et les livrables locaux restent indépendants. Aucun résultat de test n’est déduit des statuts source.'));
 const feedback=el('p');feedback.setAttribute('role','status');host.append(feedback);
 const safe=fn=>{try{fn()}catch(e){feedback.textContent=e.message;feedback.setAttribute('role','alert')}};
 const grid=el('div');grid.className='pilot-dashboard';
 const active=db.projects.find(p=>p.id===db.active);
 for(const p of rows){
  const card=el('article');card.className='pilot-card';card.dataset.registryProject=p.id;
  card.append(el('h3',p.name),el('p',p.items.length?p.items.length+' éléments documentés':'Backlog à consolider'),el('p',p.localProjectId?'Espace local rattaché · '+p.localItemCount+' exigences locales':'Aucun espace local rattaché'));
  if(p.source)card.append(sourceLink(p.source,'Source projet'));
  if(p.localProjectId)card.append(button('Ouvrir l’espace — '+p.name,()=>safe(()=>open(p.localProjectId))));
  else{
   card.append(button('Créer l’espace — '+p.name,()=>safe(()=>apply(createRegisteredProject(db,portfolioRegistry,p.id,newId())))));
   if(active&&!localRegistryId(active))card.append(button('Rattacher au projet actif : '+active.name,()=>safe(()=>apply(associateProject(db,portfolioRegistry,p.id,active.id)))));
  }
  if(p.items.length){const d=el('details');d.append(el('summary','Consulter le backlog ('+p.items.length+')'));showItems(d,p);card.append(d)}
  grid.append(card);
 }
 host.append(grid);
}
