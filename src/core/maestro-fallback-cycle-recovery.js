// Host-wide privilege: a project-scoped grant is insufficient for a global cycle lock.
export function createFallbackCycleRecovery({store,authorizeOperator,verifyEvidence,clock=Date.now}){
 if(![store?.inspectCycle,store?.recoverCycle,authorizeOperator,verifyEvidence,clock].every(f=>typeof f==='function'))throw Error('INVALID_CONFIGURATION');
 return async function recover({credential,owner,evidenceId}){
 const actor=await authorizeOperator(credential,'fallback:recover-global-cycle');
 if(typeof actor!=='string'||!actor)throw Error('FORBIDDEN');
 if(store.inspectCycle()?.owner!==owner)return {status:'claim-changed'};
 const proof=await verifyEvidence({owner,evidenceId});
 if(proof?.owner!==owner||proof?.instanceStopped!==true||proof?.workReconciled!==true||typeof proof.digest!=='string'||!/^[a-f0-9]{64}$/.test(proof.digest))throw Error('RECOVERY_EVIDENCE_REQUIRED');
 if(await authorizeOperator(credential,'fallback:recover-global-cycle')!==actor)throw Error('FORBIDDEN');
 return {status:store.recoverCycle({owner,evidence:proof.digest,actor,now:clock()})?'recovered':'claim-changed'};
 };
}
