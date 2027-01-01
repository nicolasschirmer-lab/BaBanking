const stages=[['open','Ouverture','Maestro'],['diagnosing','Diagnostic et correction','Architecte'],['retesting','Recette','Éclaireur'],['qualifying','Qualification','Sentinelle'],['qualified','Validation','Maestro'],['closed','Clôture','Maestro']];
export function renderAnomalyTimeline(root,entry){
 if(!entry||!stages.some(([id])=>id===entry.status)||!Array.isArray(entry.lifecycle??[]))throw Error('INVALID_ANOMALY');
 const doc=root.ownerDocument;
 const make=(tag,value)=>{const el=doc.createElement(tag);el.textContent=value;return el;};
 root.replaceChildren();
 root.append(make('h3','Cycle de vie de l’anomalie'));
 const list=make('ol',''),detail=make('section','');
 detail.setAttribute('aria-live','polite');
 const buttons=[];
 function select(id){
 for(const [key,button] of buttons)button.setAttribute('aria-pressed',String(key===id));
 const stage=stages.find(s=>s[0]===id);
 detail.replaceChildren(make('h4',stage[1]));
 if(id==='open')detail.append(make('p','Première détection : '+(entry.firstSeen??'Non renseignée')));
 const events=(entry.lifecycle??[]).filter(e=>e.to===id||e.from===id);
 if(!events.length&&id!=='open')detail.append(make('p','Aucune transition enregistrée.'));
 for(const e of events){
 const line=make('p',[e.at,e.actor,e.action,e.from+' → '+e.to].join(' · '));
 line.style.overflowWrap='anywhere';
 const proof=make('p','Preuve : '+(e.evidence??'Non renseignée'));proof.style.overflowWrap='anywhere';
 detail.append(line,proof);
 }
 }
 for(const [id,label,agent] of stages){
 const item=make('li',''),button=make('button',label+' — '+agent+(entry.status===id?' (étape actuelle)':''));
 button.type='button';button.style.whiteSpace='normal';button.style.maxWidth='100%';
 if(entry.status===id)button.setAttribute('aria-current','step');
 button.addEventListener('click',()=>select(id));buttons.push([id,button]);item.append(button);list.append(item);
 }
 root.append(list,detail);select(entry.status);
}
