import {simulateCredit,simulateInvoiceFinancing} from './finance.js';

// Presentation only: no business calculation in browser event handlers.
export function creditScheduleCsv(rows){
 return ['Mois;Mensualité;Intérêts;Capital;Solde',...rows.map(r=>[r.month,r.payment,r.interest,r.principal,r.balance].map(n=>n.toFixed(2)).join(';'))].join('\n');
}
function number(doc,id){
 const raw=doc.getElementById(id).value;
 if(typeof raw!=='string'||!raw.trim()||!Number.isFinite(Number(raw)))throw Error('Complétez tous les champs avec des valeurs numériques.');
 return Number(raw);
}
const creditFields=[
 ['Capital (€)','cap','200000'],['Taux nominal annuel (%)','rate','3.5','0.01'],
 ['Durée (mois)','months','240'],['Frais initiaux (€)','fees','1000'],['Assurance mensuelle (€)','ins','30']
];
const invoiceFields=[
 ['Facture TTC (€)','invoice','10000'],['Quotité de financement (%)','advance','90'],
 ['Commission (%)','commission','1'],['Taux annuel financement (%)','interest','5'],['Durée (jours)','days','60']
];
function appendForm(host,doc,credit){
 for(const [caption,id,value,step] of credit?creditFields:invoiceFields){
  const label=doc.createElement('label'),input=doc.createElement('input');
  label.textContent=caption;input.id=id;input.type='number';input.defaultValue=value;input.value=value;
  if(step!==undefined)input.step=step;
  label.append(input);host.append(label);
 }
 const explanation=doc.createElement('p');
 explanation.textContent=credit?'Simulation indicative : mensualités constantes, déblocage unique, frais initiaux et assurance fixe.':'Simulation indicative : commission sur la facture et intérêts sur l’avance (base 360 jours).';
 const button=doc.createElement('button');button.id='calc';button.type='button';button.textContent=credit?'Calculer':'Simuler';
 const output=doc.createElement('pre');output.id='out';output.setAttribute('aria-live','polite');
 host.append(explanation,button,output);
}
export function renderFinance(host,module,{document:doc,download}){
 if(module!=='Crédit'&&module!=='Affacturage')throw Error('Module financier inconnu.');
 const credit=module==='Crédit';
 appendForm(host,doc,credit);
 doc.getElementById('calc').onclick=()=>{
  const output=doc.getElementById('out');
  // Never offer a previously calculated schedule after an invalid recalculation.
  doc.getElementById('csv')?.remove();
  try{
   if(credit){
    const r=simulateCredit({capital:number(doc,'cap'),rate:number(doc,'rate'),months:number(doc,'months'),fees:number(doc,'fees'),insurance:number(doc,'ins')});
    output.textContent=`Mensualité hors assurance : ${r.monthly.toFixed(2)} €\nTAEG indicatif : ${r.annual.toFixed(2)} %\nCoût total : ${r.cost.toFixed(2)} €`;
    const data=creditScheduleCsv(r.rows),b=doc.createElement('button');
    b.id='csv';b.textContent='Exporter amortissement CSV';b.onclick=()=>download('amortissement.csv',data,'text/csv');host.append(b);
   }else{
    const r=simulateInvoiceFinancing({invoiceAmount:number(doc,'invoice'),advance:number(doc,'advance'),commission:number(doc,'commission'),rate:number(doc,'interest'),days:number(doc,'days'),dayBasis:360});
    output.textContent=`Financement brut : ${r.gross.toFixed(2)} €\nPart non financée : ${r.unfunded.toFixed(2)} €\nCommission : ${r.fee.toFixed(2)} €\nIntérêts estimés (base ${r.dayBasis}) : ${r.interest.toFixed(2)} €\nNet indicatif après frais : ${r.net.toFixed(2)} €`;
   }
  }catch(e){output.textContent='Simulation impossible : '+e.message;}
 };
}
