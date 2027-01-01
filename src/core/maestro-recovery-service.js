import {classifyRecovery} from './maestro-recovery-policy.js';
// A single bounded page per call; no runner start or automatic retry.
export async function reconcileExecutionPage({states,observer,authorize,after='0',limit=100}) {
 if(states?.mode!=='postgres'||!['pending','transition','release'].every(k=>typeof states[k]==='function')||typeof observer?.observe!=='function'||typeof observer?.verify!=='function'||typeof authorize!=='function')throw new TypeError('Missing recovery boundary');
 const records=await states.pending(after,limit);
 const results=[];
 for(const record of records){
  try {
   if(await authorize(record)!==true){results.push({token:record.token,status:'authorization-denied'});continue;}
   let observation=null;
   if(record.executionId&&record.leasePresent===true){
    const evidence=await observer.observe(record);
    if(evidence&&await observer.verify(evidence,record)===true)observation={...evidence,verified:true};
   }
   const decision=classifyRecovery(record,observation);
   let status=decision.action;
   if(decision.action==='CONFIRM_STOP_CANDIDATE')status=await states.transition(record.token,record.revision,'STOPPED',record.executionId)===true?'stop-confirmed':'state-conflict';
   // Release requires a separate observation on a subsequent pass.
   if(decision.action==='RELEASE_CANDIDATE')status=await states.release(record.token,record.revision,record.executionId)===true?'released':'state-conflict';
   results.push({token:record.token,status,reason:decision.reason});
  }catch{results.push({token:record.token,status:'reconciliation-required'});}
 }
 return {results,nextCursor:records.length?records[records.length-1].token:after,hasMore:records.length===limit};
}
