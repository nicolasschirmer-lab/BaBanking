export function renderAgentTelemetry(root,data){
 const doc=root.ownerDocument;
 const make=(tag,text)=>{const e=doc.createElement(tag);e.textContent=text;return e;};
 if(data.agents!==undefined){
 const names={architecte:'Architecte',eclaireur:'Éclaireur',sentinelle:'Sentinelle',maestro:'Maestro'};
 const panel=make('section','');panel.append(make('h4','Supervision des agents'));
 for(const a of data.agents){
 const article=make('article','');article.style.overflowWrap='anywhere';
 article.append(make('h5',names[a.agent]),make('p',a.configured?'Agent configuré — disponibilité non vérifiée':'Agent non configuré'),make('p','Réservées : '+a.reserved+' · Engagées : '+a.claimed+' · Terminées : '+a.completed),make('p','Dernière mission : '+(a.lastMissionAt??'Aucune')));
 panel.append(article);
 }
 root.append(panel);
 if(data.status.telemetryHealthy===false)panel.append(make('p','Télémétrie dégradée — mesures potentiellement incomplètes.'));
 if(data.telemetry!==undefined){
 const metrics=make('section','');metrics.append(make('h4','Performances des communications — historique conservé'));
 for(const m of data.telemetry){
 const item=make('article','');item.style.overflowWrap='anywhere';item.append(make('h5',names[m.agent]),make('p','Communications : '+m.communications+' · Incidents : '+m.errors),make('p','Réussite des communications : '+(m.communicationSuccessRate===null?'Non mesurée':(100*m.communicationSuccessRate).toFixed(1)+' %')),make('p','Temps moyen : '+(m.meanResponseMs===null?'Non mesuré':m.meanResponseMs.toFixed(1)+' ms')),make('p','Dernière communication : '+(m.lastCommunicationAt??'Aucune')));metrics.append(item);
 }root.append(metrics);
 }
 }
}
