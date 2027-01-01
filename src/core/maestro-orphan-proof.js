// Trust boundary only. No persistence or release capability.
export async function verifyOrphanStop({record, envelope, verifier, now=Date.now(), maxAgeMs=60000}) {
 if (!Number.isSafeInteger(now)||!Number.isSafeInteger(maxAgeMs)||maxAgeMs<1||maxAgeMs>300000) throw new TypeError('Invalid freshness policy');
 if(typeof verifier?.authenticate!=='function'||typeof verifier?.confirmFence!=='function') return {status:'hold',reason:'missing-trust-provider'};
 try {
  const proof=await verifier.authenticate(envelope);
  const fields=['token','workId','agentId','environmentId','executionId'];
  if(!proof||!fields.every(k=>typeof record?.[k]==='string'&&record[k].trim()!==''&&proof[k]===record[k])) return {status:'hold',reason:'identity-unconfirmed'};
  if(proof.state!=='STOPPED'||proof.audience!=='maestro-orphan-resolution'||typeof proof.issuer!=='string'||!proof.issuer.trim()||typeof proof.externalId!=='string'||!proof.externalId.trim()) return {status:'hold',reason:'invalid-proof'};
  if(!Number.isSafeInteger(proof.observedAt)||!Number.isSafeInteger(proof.expiresAt)||proof.observedAt>now||now-proof.observedAt>maxAgeMs||proof.expiresAt<=now||proof.expiresAt-proof.observedAt>maxAgeMs) return {status:'hold',reason:'stale-proof'};
  if(await verifier.confirmFence(proof)!==true) return {status:'hold',reason:'restart-not-fenced'};
  return {status:'evidence-candidate',proof};
 } catch {return {status:'hold',reason:'verification-failed'};}
}
