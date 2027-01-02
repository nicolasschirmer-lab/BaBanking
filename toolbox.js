import {header,button,field,tabs,bindForm,bindClick,download,copy,notice,money,fmt,csv,select} from './ui.js';
import {taeg,amortize,factoring} from './finance.js';
const templates={
 'Compte rendu d’atelier':'# Compte rendu d’atelier — [Sujet]\n\n## Participants / date\n\n## Objectif\n\n## Points abordés\n\n## Décisions\n\n## Questions ouvertes\n\n## Actions (responsable, échéance, statut)',
 'Note de cadrage':'# Note de cadrage — [Sujet]\n\n## Contexte et enjeux\n\n## Objectifs mesurables\n\n## Périmètre / hors périmètre\n\n## Parties prenantes\n\n## Planning et jalons\n\n## Risques et dépendances\n\n## Livrables et validation',
 'Règle de gestion':'# Règle de gestion — [Sujet]\n\nRéférence :\n\nDéclencheur :\n\nCondition :\n\nTraitement :\n\nExceptions :\n\nCritères de test :',
 'Spécification fonctionnelle':'# Spécification fonctionnelle — [Sujet]\n\n## Contexte / objectif\n\n## Acteurs\n\n## Parcours nominal / alternatifs\n\n## Règles\n\n## Données/interfaces\n\n## Critères d’acceptation',
 'Plan de recette':'# Plan de recette — [Sujet]\n\n## Périmètre\n\n## Environnement et données\n\n## Stratégie\n\n## Scénarios\n\n## Critères de sortie\n\n## Anomalies et réserves'
};
const number=(label,name,val,min=0,max=null,step='any')=>field(label,name,val,'number','required min="'+min+'" '+(max===null?'':'max="'+max+'"')+' step="'+step+'"');
const values=d=>Object.fromEntries(Object.entries(d).map(([k,v])=>[k,Number(v)]));
export function render(ctx,tab){const t=['taeg','amort','factoring','docs'].includes(tab)?tab:'taeg';let out=header('Outils métier','Boîte à outils','Simulations bancaires indicatives et modèles documentaires.')+tabs('toolbox',t,[['taeg','TAEG'],['amort','Amortissement'],['factoring','Affacturage & DSO'],['docs','Modèles documentaires']]);
 if(t==='taeg')out+=notice('Simulation indicative : mensualités constantes, déblocage unique, frais initiaux et assurance mensuelle. Ne constitue pas un calcul réglementaire certifié.',true)+`<section class="panel"><h2>Calculateur de TAEG</h2><form id="taeg-form" class="form-grid">${number('Capital emprunté (€)','capital',200000,1)}${number('Taux nominal annuel (%)','rate',3.5,0)}${number('Durée (mois)','months',240,1,1200,1)}${number('Frais initiaux obligatoires (€)','fees',2500)}${number('Assurance mensuelle (€)','insurance',35)}<div class="actions wide">${button('Calculer le TAEG','calc-taeg','primary','submit')}</div></form><div id="taeg-result" class="results" aria-live="polite"></div></section>`;
 if(t==='amort')out+=notice('Différé partiel : intérêts payés pendant le différé, remboursement du capital ensuite. Frais annexes exclus.',true)+`<section class="panel"><h2>Échéancier de crédit</h2><form id="amort-form" class="form-grid">${number('Capital (€)','capital',200000,1)}${number('Taux nominal annuel (%)','rate',3.5)}${number('Durée totale (mois)','months',240,1,1200,1)}${number('Différé partiel (mois)','defer',0,0,1199,1)}${number('Assurance mensuelle (€)','insurance',35)}<div class="actions wide">${button('Générer le tableau','calc-amort','primary','submit')}<button class="button subtle" id="csv-amort" type="button" disabled>Exporter CSV</button></div></form><div id="amort-result" class="results" aria-live="polite"></div></section>`;
 if(t==='factoring')out+=notice('Hypothèses simplifiées : quotité et réserve appliquées à l’encours déclaré. De vrais financements dépendent du contrat, de l’éligibilité, des plafonds et des litiges.',true)+`<section class="panel"><h2>Financement du poste clients</h2><form id="fact-form" class="form-grid">${number('Encours éligible (€)','receivables',100000)}${number('Quotité de financement (%)','advance',90,0,100)}${number('Réserve / fonds de garantie (%)','reserve',10,0,100)}${number('Chiffre d’affaires annuel (€)','revenue',1200000)}${number('Créances moyennes (€)','average',150000)}${number('Taux de financement annuel (%)','rate',4.5)}${number('Durée de financement (jours)','days',30)}<div class="actions wide">${button('Calculer','calc-factor','primary','submit')}</div></form><div id="fact-result" class="results" aria-live="polite"></div></section>`;
 if(t==='docs')out+=`<section class="panel"><h2>Générateur de trames</h2><form id="doc-form" class="form-grid">${select('Type de document','type',Object.keys(templates),Object.keys(templates)[0])}${field('Sujet','subject',ctx.project?.name||'','text','required')}<div class="actions wide">${button('Générer','gen-doc','primary','submit')}</div></form><label class="field" style="margin-top:15px">Document<textarea id="doc-result" class="mono" rows="15" placeholder="La trame apparaîtra ici."></textarea></label><div class="actions">${button('Copier','copy-doc','subtle')}${button('Exporter Markdown','export-doc')}</div></section>`;
 return out}
// Results are composed as nodes; even exceptional or unexpected values are text.
const node=(tag,className='',text)=>{const n=document.createElement(tag);if(className)n.className=className;if(text!==undefined)n.textContent=String(text);return n};
function metrics(items){
 const grid=node('div','grid cols3');
 for(const [label,value] of items){
  const result=node('div','result');result.append(node('div','label',label),node('div','value',value));grid.append(result);
 }
 return grid;
}
function amortizationTable(rows){
 const outer=node('div');outer.style.marginTop='18px';
 const wrap=node('div','table-wrap'),table=node('table'),head=node('thead'),header=node('tr'),body=node('tbody');
 for(const title of ['Mois','Échéance','Intérêts','Capital','Assurance','CRD']){
  const cell=node('th','',title);cell.scope='col';header.append(cell);
 }
 head.append(header);
 for(const x of rows){
  const row=node('tr');row.append(node('td','',x.month));
  for(const amount of [x.payment,x.interest,x.principal,x.insurance,x.balance])row.append(node('td','',money(amount)));
  body.append(row);
 }
 table.append(head,body);wrap.append(table);outer.append(wrap);return outer;
}
function run(id,fn){
 const host=document.getElementById(id);
 try{host.replaceChildren(...fn());}catch(e){host.replaceChildren(node('div','notice warn',e instanceof Error?e.message:String(e)));}
}
export function bind(ctx){
 bindForm('taeg-form',d=>run('taeg-result',()=>{
  const r=taeg(values(d));return [metrics([['TAEG annuel indicatif',fmt(r.annual,3)+' %'],['Mensualité hors assurance',money(r.monthly)],['Mensualité assurance incluse',money(r.withInsurance)],['Coût total estimé',money(r.cost)],['Intérêts',money(r.interest)],['Frais initiaux',money(r.fees)]])];
 }));
 let schedule=[];
 bindForm('amort-form',d=>{
  schedule=[];const exportButton=document.getElementById('csv-amort');exportButton.disabled=true;
  run('amort-result',()=>{
   const r=amortize(values(d)),result=[metrics([['Mensualité après différé',money(r.regular)],['Total intérêts',money(r.interestTotal)],['Coût total',money(r.cost)]]),amortizationTable(r.rows)];
   schedule=r.rows;exportButton.disabled=false;return result;
  });
 });
 bindClick('csv-amort',()=>{if(schedule.length)download('tableau-amortissement.csv',csv([['Mois','Échéance hors assurance','Intérêts','Capital','Assurance','CRD'],...schedule.map(r=>[r.month,r.payment,r.interest,r.principal,r.insurance,r.balance].map((n,i)=>i===0?n:n.toFixed(2).replace('.',',')))]),'text/csv;charset=utf-8')});
 bindForm('fact-form',d=>run('fact-result',()=>{
  const r=factoring(values(d));return [metrics([['Avance brute',money(r.gross)],['Réserve',money(r.hold)],['Financement net indicatif',money(r.net)],['DSO',r.dso===null?'Non calculable':fmt(r.dso,1)+' jours'],['Coût estimé',money(r.cost)]])];
 }));
 bindForm('doc-form',d=>{document.getElementById('doc-result').value=templates[d.type].replace('[Sujet]',d.subject)});
 bindClick('copy-doc',()=>copy(document.getElementById('doc-result').value).then(()=>ctx.toast('Document copié.')).catch(()=>ctx.toast('Copie impossible.')));
 bindClick('export-doc',()=>download('trame-documentaire.md',document.getElementById('doc-result').value));
}
