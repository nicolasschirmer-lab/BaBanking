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
