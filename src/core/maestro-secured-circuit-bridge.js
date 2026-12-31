import {createCircuitAgentBridge} from './maestro-circuit-agent-bridge.js';
import {createSignaturePolicy} from './maestro-signature-policy.js';
// Task receipt verifiers must authenticate the complete scope and structured result.
// Legacy anomaly evidence signatures are not compatible with this contract.
export function createSecuredCircuitBridge({transports,authorize,profiles,requiredProfile}){
 const policy=createSignaturePolicy({profiles,requiredProfile});
 return createCircuitAgentBridge({transports,authorize,verifyReceipt:(receipt,scope)=>{
 if(!receipt||!Object.hasOwn(receipt,'profile')||!Object.hasOwn(receipt,'signature'))return false;
 return policy.verify({profile:receipt.profile,evidence:receipt},scope);
 }});
}
