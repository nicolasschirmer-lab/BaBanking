export interface CreditInput {capital:number;annualRate:number;months:number;fees:number;monthlyInsurance:number}
export function calculateCredit(x:CreditInput){
 const {capital:c,annualRate:rate,months:n,fees:f,monthlyInsurance:a}=x;
 if(![c,rate,n,f,a].every(Number.isFinite)||!(c>0&&rate>=0&&Number.isInteger(n)&&n>0&&n<=1200&&f>=0&&f<c&&a>=0))throw new Error('Paramètres de crédit invalides.');
 const r=rate/1200;
 const payment=r?c*r/(-Math.expm1(-n*Math.log1p(r))):c/n;
 const cash=payment+a;
 const pv=(q:number)=>q===0?cash*n:cash*(-Math.expm1(-n*Math.log1p(q)))/q;
 let lo=0,hi=1;
 if(pv(hi)>c-f)throw new Error('TAEG hors domaine de calcul.');
 for(let i=0;i<80;i++){const q=(lo+hi)/2;if(pv(q)>c-f)lo=q;else hi=q;}
 const taeg=100*Math.expm1(12*Math.log1p((lo+hi)/2));
 let balance=c;
 const rows=Array.from({length:n},(_,i)=>{const interest=balance*r;const principal=payment-interest;balance-=principal;return {month:i+1,payment,interest,principal,balance:Math.max(0,balance)};});
 const totalCost=n*cash+f-c;
 if(![payment,taeg,totalCost,...rows.flatMap(v=>Object.values(v))].every(Number.isFinite))throw new Error('Résultat hors domaine numérique.');
 return {payment,taeg:rate===0&&f===0&&a===0?0:taeg,totalCost,rows};
}
export function amortizationCsv(result:ReturnType<typeof calculateCredit>):string{return ['Mois;Mensualité;Intérêts;Capital;Solde',...result.rows.map(r=>[r.month,r.payment,r.interest,r.principal,r.balance].map(v=>v.toFixed(2)).join(';'))].join('\n');}
