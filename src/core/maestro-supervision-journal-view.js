export function renderSupervisionJournal(root,data){
 const make=(tag,text)=>{const e=root.ownerDocument.createElement(tag);e.textContent=text;return e;};
 const history=make('ul','');
 for(const e of data.history){const label=e.state==='completed'?'Cycle terminé — '+e.processed+' anomalies examinées':e.state==='blocked'?'Cycle bloqué':'Cycle en échec';history.append(make('li',String(e.at)+' — '+label));}
 root.append(make('h4','Derniers cycles'),history);
 if(data.securityAuditAvailable!==undefined){const audit=make('p',data.securityAuditAvailable?'Journal de sécurité : disponible':'Journal de sécurité : dégradé — traçabilité potentiellement incomplète.');audit.setAttribute('role',data.securityAuditAvailable?'status':'alert');root.append(audit);}
}
