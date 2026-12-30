// Illustrative EUR policy; eligibility only, no accounting side effects.
function cents(v) {
  if(typeof v!=='number'||!Number.isFinite(v)||v<0||!Number.isSafeInteger(Math.round(v*100))||Math.abs(v*100-Math.round(v*100))>1e-7) throw new Error('Invalid monetary amount');
  return Math.round(v*100);
}
export function simulateFrottement(i) {
  if(!i||typeof i!=='object') throw new Error('Missing input');
  const result=(decision,gapCents=null)=>({decision,gapCents,posted:false});
  if(i.invoiceExists!==true) return result('unknown-invoice');
  if(i.currency!=='EUR'||i.paymentCurrency!=='EUR') return result('currency-blocked');
  const due=cents(i.remainingDue),gap=due-cents(i.allocatedPayment);
  if(gap===0) return result('exact',gap);
  if(gap<0) return result('overpayment',gap);
  if(i.paymentType!=='final') return result('partial-or-unqualified',gap);
  if(i.blockingDispute!==false||i.authorized!==true) return result('control-blocked',gap);
  if(i.reason==='bank-fees') return result('manual-review',gap);
  if(typeof i.inclusive!=='boolean') return result('policy-missing',gap);
  const checks=[];
  const compare=(a,b)=>i.inclusive?a<=b:a<b;
  if(i.threshold!=null) checks.push(compare(gap,cents(i.threshold)));
  if(i.relativePercent!=null){
    const bp=cents(i.relativePercent);
    if(bp>10000) throw new Error('Invalid relative threshold');
    checks.push(compare(BigInt(gap)*10000n,BigInt(due)*BigInt(bp)));
  }
  if(!checks.length||(checks.length>1&&!['AND','OR'].includes(i.combination))) return result('policy-missing',gap);
  if(!(i.combination==='OR'?checks.some(Boolean):checks.every(Boolean))) return result('above-threshold',gap);
  if(i.cumulativeLimit!=null){
    if(i.priorAdjustment==null) return result('policy-missing',gap);
    if(BigInt(cents(i.priorAdjustment))+BigInt(gap)>BigInt(cents(i.cumulativeLimit))) return result('cumulative-limit',gap);
  }
  return result('eligible',gap);
}
