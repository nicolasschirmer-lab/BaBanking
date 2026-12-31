import {createAnomalyCircuit} from './maestro-anomaly-circuit.js';
import {createSecuredCircuitHttp} from './maestro-secured-circuit-http.js';
// Remote execution must never use the volatile circuit store.
export function createDurableSecuredCircuit({store,registry,resolveGrant,agents,authorize,fetchImpl,clock}){
 if(typeof store?.recordReceipt!=='function'||typeof store?.readReceipt!=='function')throw Error('DURABLE_STORE_REQUIRED');
 const adapters=createSecuredCircuitHttp({agents,authorize,fetchImpl});
 return createAnomalyCircuit({store,registry,resolveGrant,adapters,clock});
}
