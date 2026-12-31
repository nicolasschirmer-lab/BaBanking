import test from 'node:test';
import assert from 'node:assert/strict';
import {createMemoryAnomalyStore} from '../src/core/maestro-anomaly-circuit.js';
import {createDurableSecuredCircuit} from '../src/core/maestro-durable-secured-circuit.js';
test('remote secured circuit refuses volatile store before agent configuration',()=>{assert.throws(()=>createDurableSecuredCircuit({store:createMemoryAnomalyStore()}),/DURABLE_STORE_REQUIRED/);});
test('remote secured circuit refuses incomplete receipt store',()=>{assert.throws(()=>createDurableSecuredCircuit({store:{recordReceipt(){}}}),/DURABLE_STORE_REQUIRED/);});
