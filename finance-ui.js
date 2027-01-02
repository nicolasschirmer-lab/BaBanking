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
const creditMarkup='<label>Capital (€)<input id="cap" type="number" value="200000"></label><label>Taux nominal annuel (%)<input id="rate" type="number" value="3.5" step="0.01"></label><label>Durée (mois)<input id="months" type="number" value="240"></label><label>Frais initiaux (€)<input id="fees" type="number" value="1000"></label><label>Assurance mensuelle (€)<input id="ins" type="number" value="30"></label><p>Simulation indicative : mensualités constantes, déblocage unique, frais initiaux et assurance fixe.</p><button id="calc">Calculer</button><pre id="out" aria-live="polite"></pre>';
const invoiceMarkup='<label>Facture TTC (€)<input id="invoice" type="number" value="10000"></label><label>Quotité de financement (%)<input id="advance" type="number" value="90"></label><label>Commission (%)<input id="commission" type="number" value="1"></label><label>Taux annuel financement (%)<input id="interest" type="number" value="5"></label><label>Durée (jours)<input id="days" type="number" value="60"></label><p>Simulation indicative : commission sur la facture et intérêts sur l’avance (base 360 jours).</p><button id="calc">Simuler</button><pre id="out" aria-live="polite"></pre>';
export function renderFinance(host,module,{document:doc,download}){
 if(module!=='Crédit'&&module!=='Affacturage')throw Error('Module financier inconnu.');
 const credit=module==='Crédit';
 host.insertAdjacentHTML('beforeend',credit?creditMarkup:invoiceMarkup);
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
