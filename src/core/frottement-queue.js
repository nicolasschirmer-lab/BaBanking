import {createFrottementLedger} from './frottement-ledger.js';
// One shared ledger instance in one JS process. Not a distributed lock.
export function createQueuedFrottementLedger(initialDue) {
  const ledger=createFrottementLedger(initialDue);
  let tail=Promise.resolve();
  function enqueue(operation){
    const next=tail.then(operation);
    tail=next.then(()=>undefined,()=>undefined);
    return next;
  }
  return {
    apply(id,input,approve=false){
      const snapshot=JSON.parse(JSON.stringify(input));
      return enqueue(()=>ledger.apply(id,snapshot,approve));
    },
    cancel(id){return enqueue(()=>ledger.cancel(id));},
    snapshot(){return enqueue(()=>ledger.snapshot());}
  };
}
