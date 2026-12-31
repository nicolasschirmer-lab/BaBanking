import {createEvidenceVerifier} from './maestro-agent-evidence-signature.js';
import {createSignaturePolicy} from './maestro-signature-policy.js';
// Explicit classical profile; not a post-quantum signature.
export function createClassicalEvidenceProfile({publicKeys}){
 const verify=createEvidenceVerifier({publicKeys});
 return createSignaturePolicy({requiredProfile:'ed25519-v1',profiles:{'ed25519-v1':(e,s)=>{
 if(!s||!['agent','tenantId','projectId','anomalyId','operation','idempotencyKey','actor'].every(k=>typeof s[k]==='string'&&s[k].length>0&&e?.[k]===s[k])||!Number.isSafeInteger(s.expectedVersion)||e.expectedVersion!==s.expectedVersion)return false;
 return verify(e);
 }}});
}
