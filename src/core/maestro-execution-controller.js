// Controller boundary: injected runner must provide authenticated, durable stop evidence.
// No automatic release on timeout, exception or unknown execution state.
export async function executeReservedWork(args) {
 return executePersistentWork(args);
}

// Persistent path: only a successful durable claim permits a runner start.
export async function executePersistentWork({reservation,runner,states,authorize}) {
 const lease=reservation?.lease;
 if(reservation?.status!=='reserved'||!lease||reservation.id!==lease.workId||typeof lease.token!=='string')throw new TypeError('Invalid reservation');
 if(states?.mode!=='postgres'||!['register','transition','release'].every(k=>typeof states[k]==='function')||!['start','waitForStop','verifyStop'].every(k=>typeof runner?.[k]==='function')||typeof authorize!=='function')throw new TypeError('Missing persistent execution boundary');
 const pending=status=>({status,reconciliationRequired:true});
 if(await authorize(lease)!==true)return pending('authorization-denied');
 if(await states.register(lease.token,lease.workId)!==true)return pending('registration-refused');
 if(await states.transition(lease.token,0,'STARTING')!==true)return pending('claim-refused');
 // Unknown outcomes retain the lease; never retry start blindly.
 const execution=await runner.start({...lease});
 if(typeof execution?.id!=='string'||!execution.id.trim())return pending('unknown-execution');
 if(await states.transition(lease.token,1,'RUNNING',execution.id)!==true)return pending('start-unconfirmed');
 const evidence=await runner.waitForStop(execution.id);
 if(evidence?.executionId!==execution.id||evidence?.token!==lease.token||evidence?.workId!==lease.workId||await runner.verifyStop(evidence)!==true)return pending('stop-unconfirmed');
 if(await states.transition(lease.token,2,'STOPPED',execution.id)!==true)return pending('stop-state-unconfirmed');
 if(await states.release(lease.token,3,execution.id)!==true)return pending('release-unconfirmed');
 return {status:'stopped',executionId:execution.id,workId:lease.workId};
}
