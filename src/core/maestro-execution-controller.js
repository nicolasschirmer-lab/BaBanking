// Controller boundary: injected runner must provide authenticated, durable stop evidence.
// No automatic release on timeout, exception or unknown execution state.
export async function executeReservedWork({reservation,runner,leases,authorize}) {
 const lease=reservation?.lease;
 if(reservation?.status!=='reserved'||!lease||typeof lease.token!=='string'||reservation.id!==lease.workId)throw new TypeError('Invalid reservation');
 if(leases?.mode!=='postgres'||typeof leases.release!=='function'||typeof runner?.start!=='function'||typeof runner?.waitForStop!=='function'||typeof runner?.verifyStop!=='function'||typeof authorize!=='function')throw new TypeError('Missing execution boundary');
 if(await authorize(lease)!==true)return {status:'authorization-denied',reconciliationRequired:true};
 const execution=await runner.start({...lease});
 if(typeof execution?.id!=='string'||!execution.id)throw new Error('Unknown execution identity; reconciliation required');
 const evidence=await runner.waitForStop(execution.id);
 if(evidence?.executionId!==execution.id||evidence?.token!==lease.token||evidence?.workId!==lease.workId||await runner.verifyStop(evidence)!==true)return {status:'stop-unconfirmed',reconciliationRequired:true};
 const released=await leases.release(lease.token,lease.workId,{workerStopped:true});
 if(released!==true)return {status:'release-unconfirmed',reconciliationRequired:true};
 return {status:'stopped',executionId:execution.id,workId:lease.workId};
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
