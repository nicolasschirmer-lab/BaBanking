// Provider contract: the injected trust service authenticates signed bytes,
// enforces issuer/audience/key policy, and returns authenticated claims.
// No local decoding of untrusted claims, algorithm negotiation or fallback.
export function createOrphanTrustProvider({trustService,fenceService}) {
 if(typeof trustService?.verifySignedEvidence!=='function'||typeof fenceService?.verifyDurableFence!=='function') throw new TypeError('Missing trust service');
 return Object.freeze({
  async authenticate(envelope) {
   if(typeof envelope!=='string'||!envelope.length||envelope.length>65536) throw new TypeError('Invalid evidence envelope');
   const result=await trustService.verifySignedEvidence({envelope,audience:'maestro-orphan-resolution',purpose:'orphan-stop'});
   if(result?.verified!==true||!result.claims||typeof result.claims!=='object'||Array.isArray(result.claims)) throw new Error('Evidence authentication refused');
   return Object.freeze({...result.claims});
  },
  async confirmFence(proof) {
   const result=await fenceService.verifyDurableFence({token:proof.token,workId:proof.workId,agentId:proof.agentId,environmentId:proof.environmentId,executionId:proof.executionId,issuer:proof.issuer,evidenceId:proof.externalId});
   return result?.verified===true&&result?.restartPrevented===true;
  }
 });
}
