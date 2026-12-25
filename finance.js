const check=(condition,msg)=>{if(!condition)throw Error(msg)};
const finite=(...args)=>args.every(Number.isFinite);
export function payment(capital,rate,months){check(finite(capital,rate,months)&&capital>0&&rate>=0&&Number.isInteger(months)&&months>0&&months<=1200,'Capital, taux ou durée invalides.');let r=rate/1200;return r===0?capital/months:capital*r/(-Math.expm1(-months*Math.log1p(r)))}
export function taeg({capital,rate,months,fees=0,insurance=0}){
 check(finite(capital,rate,months,fees,insurance)&&fees>=0&&fees<capital&&insurance>=0,'Vérifiez les frais et l’assurance.');
 const monthly=payment(capital,rate,months),out=monthly+insurance,net=capital-fees;
 // Present value of constant outflows less net funds. Decreasing in r.
 const residual=r=>r===0?out*months-net:out*(-Math.expm1(-months*Math.log1p(r)))/r-net;
 let lo=0,hi=.1;while(residual(hi)>0&&hi<100)hi*=2;check(residual(hi)<=0,'Taux hors plage calculable.');
 for(let i=0;i<100;i++){const m=(lo+hi)/2;if(residual(m)>0)lo=m;else hi=m}
 const irr=out*months===net?0:(lo+hi)/2;return {monthly,withInsurance:out,annual:Math.expm1(12*Math.log1p(irr))*100,cost:out*months+fees-capital,interest:monthly*months-capital,fees};
}
export function amortize({capital,rate,months,defer=0,insurance=0}){check(finite(capital,rate,months,defer,insurance)&&Number.isInteger(defer)&&defer>=0&&defer<months&&insurance>=0,'Différé ou assurance invalide.');const regular=payment(capital,rate,months-defer),rows=[];let balance=capital,interestTotal=0;for(let i=1;i<=months;i++){const interest=balance*rate/1200;const principal=i<=defer?0:i===months?balance:Math.min(balance,Math.max(0,regular-interest));balance=Math.max(0,balance-principal);interestTotal+=interest;rows.push({month:i,payment:interest+principal,interest,principal,insurance,total:interest+principal+insurance,balance})}return{rows,regular:regular+insurance,interestTotal,insuranceTotal:insurance*months,cost:interestTotal+insurance*months}}
export function factoring({receivables,advance,reserve,revenue,average,rate,days}){check(finite(receivables,advance,reserve,revenue,average,rate,days)&&Math.min(receivables,revenue,average,rate,days)>=0&&advance>=0&&advance<=100&&reserve>=0&&reserve<=100,'Montants ou pourcentages invalides.');const gross=receivables*advance/100,hold=receivables*reserve/100;return{gross,hold,net:Math.max(0,gross-hold),dso:revenue===0?null:average/revenue*365,cost:gross*rate/100*days/365}}
