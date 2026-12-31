import {createCircuitHttpTransport} from './maestro-circuit-http-transport.js';
import {createSecuredCircuitBridge} from './maestro-secured-circuit-bridge.js';
import {createTaskReceiptVerifier} from './maestro-task-receipt-signature.js';
const roles=['architecte','eclaireur','sentinelle'];
export function createSecuredCircuitHttp({agents,authorize,fetchImpl=globalThis.fetch}){
 if(!agents||!roles.every(role=>Object.hasOwn(agents,role)&&agents[role]?.publicKey))throw Error('INVALID_AGENT_CONFIG');
 const transports=Object.fromEntries(roles.map(role=>[role,createCircuitHttpTransport({...agents[role],fetchImpl})]));
 const publicKeys=Object.fromEntries(roles.map(role=>[role,agents[role].publicKey]));
 return createSecuredCircuitBridge({transports,authorize,profiles:{'task-ed25519-v1':createTaskReceiptVerifier({publicKeys})},requiredProfile:'task-ed25519-v1'});
}
