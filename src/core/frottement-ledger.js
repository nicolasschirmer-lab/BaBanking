import {simulateFrottement} from './frottement.js';
// In-memory single-process fixture, not a production ledger.
export function createFrottementLedger(initialDue) {
  if(typeof initialDue!=='number'||!Number.isSafeInteger(initialDue)||initialDue<0) throw new Error('Invalid initial cents');
  let balance=initialDue;
  const events=new Map(), audit=[];
  function apply(id,input,approve=false) {
    if(typeof id!=='string'||!id.trim()) throw new Error('Missing event id');
    if(!input||typeof input!=='object'||Array.isArray(input)) throw new Error('Missing input');
    const fingerprint=JSON.stringify(Object.keys(input).sort().map(k=>[k,input[k]]))+String(approve);
    if(events.has(id)){
      const old=events.get(id);
      if(old.fingerprint!==fingerprint) throw new Error('Conflicting replay');
      return {...old.result,replay:true};
    }
    const decision=simulateFrottement({...input,remainingDue:balance/100});
    if(['unknown-invoice','currency-blocked'].includes(decision.decision)) return {...decision,applied:false};
    const paid=Math.round(input.allocatedPayment*100);
    const applied=Math.min(balance,paid);
    const adjustment=approve===true&&decision.decision==='eligible'?decision.gapCents:0;
    const before=balance;
    balance-=applied+adjustment;
    const result={...decision,applied:true,appliedCents:applied,adjustmentCents:adjustment,excessCents:paid-applied,balanceCents:balance};
    events.set(id,{fingerprint,result,before,cancelled:false});
    audit.push({id,type:'apply',before,after:balance});
    return {...result};
  }
  function cancel(id) {
    const event=events.get(id);
    if(!event) throw new Error('Unknown event');
    if(event.cancelled) return {balanceCents:balance,replay:true};
    // Restrict reversal to the last active event to avoid implicit reallocation.
    const active=[...events.entries()].filter(([,e])=>!e.cancelled);
    if(active.at(-1)?.[0]!==id) throw new Error('Reverse later events first');
    balance=event.before;event.cancelled=true;
    audit.push({id,type:'cancel',after:balance});
    return {balanceCents:balance,replay:false};
  }
  return {apply,cancel,snapshot:()=>({balanceCents:balance,audit:audit.map(e=>({...e}))})};
}
