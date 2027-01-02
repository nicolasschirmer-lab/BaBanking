// Portable, deterministic financial simulations. No DOM, I/O, contracts or regulatory certification.
// Rates are annual percentages, money is in currency units, periods are months or explicit days.
const check=(condition,msg)=>{if(!condition)throw Error(msg);};
const finite=(...args)=>args.every(Number.isFinite);
const checked=(x)=>{check(finite(x),'Résultat hors plage calculable.');return x;};
const nonnegative=(...args)=>finite(...args)&&args.every(x=>x>=0);
export const FINANCE_ENGINE_VERSION='1.0.0';

export function payment(capital,rate,months){
 check(finite(capital,rate,months)&&capital>0&&rate>=0&&Number.isInteger(months)&&months>0&&months<=1200,'Capital, taux ou durée invalides.');
 const r=rate/1200;
 const result=checked(r===0?capital/months:capital*r/(-Math.expm1(-months*Math.log1p(r))));
 check(result>0,'Mensualité hors plage calculable.');
 return result;
}

export function taeg({capital,rate,months,fees=0,insurance=0}){
 check(finite(capital,rate,months,fees,insurance)&&fees>=0&&fees<capital&&insurance>=0,'Vérifiez les frais et l’assurance.');
 const monthly=payment(capital,rate,months),out=checked(monthly+insurance),net=capital-fees;
 const total=checked(out*months);
 // Present value for the existing illustrative model: one net disbursement and constant monthly outflows.
 const residual=r=>r===0?total-net:out*((-Math.expm1(-months*Math.log1p(r)))/r)-net;
 let lo=0,hi=.1;
 while(residual(hi)>0&&hi<100)hi*=2;
 check(residual(hi)<=0,'Taux hors plage calculable.');
 for(let i=0;i<100;i++){const m=(lo+hi)/2;if(residual(m)>0)lo=m;else hi=m;}
 const irr=total<=net?0:(lo+hi)/2;
 return {monthly,withInsurance:out,annual:checked(Math.expm1(12*Math.log1p(irr))*100),cost:checked(total+fees-capital),interest:checked(monthly*months-capital),fees};
}

export function amortize({capital,rate,months,defer=0,insurance=0}){
 check(finite(capital,rate,months,defer,insurance)&&Number.isInteger(months)&&months>0&&months<=1200&&Number.isInteger(defer)&&defer>=0&&defer<months&&insurance>=0,'Durée, différé ou assurance invalide.');
 const regular=payment(capital,rate,months-defer),rows=[];
 let balance=capital,interestTotal=0;
 for(let i=1;i<=months;i++){
  const interest=checked(balance*rate/1200);
  const principal=i<=defer?0:i===months?balance:Math.min(balance,Math.max(0,regular-interest));
  balance=Math.max(0,balance-principal);
  interestTotal=checked(interestTotal+interest);
  rows.push({month:i,payment:checked(interest+principal),interest,principal,insurance,total:checked(interest+principal+insurance),balance});
 }
 const insuranceTotal=checked(insurance*months);
 return {rows,regular:checked(regular+insurance),interestTotal,insuranceTotal,cost:checked(interestTotal+insuranceTotal)};
}

// Explicit convention: callers must select their existing 360- or 365-day basis.
export function simpleAnnualInterest({principal,annualRate,days,dayBasis}){
 check(nonnegative(principal,annualRate,days)&&(dayBasis===360||dayBasis===365),'Montant, taux, durée ou base annuelle invalides.');
 return checked(principal*annualRate/100*days/dayBasis);
}

export function factoring({receivables,advance,reserve,revenue,average,rate,days}){
 check(nonnegative(receivables,advance,reserve,revenue,average,rate,days)&&advance<=100&&reserve<=100,'Montants ou pourcentages invalides.');
 const gross=checked(receivables*advance/100),hold=checked(receivables*reserve/100);
 // Existing encours/DSO model: reserve on declared receivables, financing-cost basis 365.
 return {gross,hold,net:Math.max(0,gross-hold),dso:revenue===0?null:checked(average/revenue*365),cost:simpleAnnualInterest({principal:gross,annualRate:rate,days,dayBasis:365})};
}

export function simulateCredit({capital,rate,months,fees=0,insurance=0}){
 const quote=taeg({capital,rate,months,fees,insurance});
 const schedule=amortize({capital,rate,months,insurance});
 return {method:'constant-monthly-indicative',indicative:true,...quote,rows:schedule.rows};
}

export function simulateInvoiceFinancing({invoiceAmount,advance,commission,rate,days,dayBasis}){
 check(nonnegative(invoiceAmount,advance,commission,rate,days)&&invoiceAmount>0&&advance<=100&&(dayBasis===360||dayBasis===365),'Montants, taux, durée ou base annuelle invalides.');
 // Existing invoice model: commission on the invoice, interest on gross funding, raw net (may be negative).
 const gross=checked(invoiceAmount*advance/100),fee=checked(invoiceAmount*commission/100);
 const interest=simpleAnnualInterest({principal:gross,annualRate:rate,days,dayBasis});
 return {method:'invoice-financing-indicative',indicative:true,dayBasis,gross,unfunded:checked(invoiceAmount-gross),fee,interest,net:checked(gross-fee-interest)};
}
