// Host-wide privilege: a project-scoped grant is insufficient for a global cycle lock.
export function createFallbackCycleRecovery({store,authorizeOperator,verifyEvidence,clock=Date.now}){
 if(![store?.inspectCycle,store?.recoverCycle,authorizeOperator,verifyEvidence,clock].every(f=>typeof f==='function'))throw Error('INVALID_CONFIGURATION');
 return async function recover({credential,owner,evidenceId}){
 const actor=await authorizeOperator(credential,'fallback:recover-global-cycle');
 if(typeof actor!=='string'||!actor)throw Error('FORBIDDEN');
 if(typeof owner!=='string'||!/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(owner)||typeof evidenceId!=='string'||!evidenceId.trim())throw Error('INVALID_RECOVERY_REQUEST');
 if(store.inspectCycle()?.owner!==owner)return {status:'claim-changed'};
 const proof=await verifyEvidence({owner,evidenceId});
 const digest=proof?.digest;
 if(proof?.owner!==owner||proof?.instanceStopped!==true||proof?.workReconciled!==true||typeof digest!=='string'||!/^[a-f0-9]{64}$/.test(digest))throw Error('RECOVERY_EVIDENCE_REQUIRED');
 if(await authorizeOperator(credential,'fallback:recover-global-cycle')!==actor)throw Error('FORBIDDEN');
 return {status:store.recoverCycle({owner,evidence:digest,actor,now:clock()})?'recovered':'claim-changed'};
 };
}
