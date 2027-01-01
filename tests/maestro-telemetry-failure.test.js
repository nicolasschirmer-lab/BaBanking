import {test} from 'node:test';
import assert from 'node:assert/strict';
import {instrumentAgentTransport} from '../src/core/maestro-agent-telemetry.js';
for(const mode of ['collector','clock']){
 test('telemetry '+mode+' failure preserves mission result',async()=>{
  let calls=0,notifications=0;
  const t=instrumentAgentTransport({agent:'architecte',transport:{submit:async()=>{calls++;return 'receipt';},lookup:async()=>null},clock:()=>{if(mode==='clock')throw Error('clock');return 1;},onFailure:()=>{notifications++;},onEvent:async()=>{throw Error('collector');}});
  assert.equal(await t.submit({}), 'receipt');
  assert.equal(calls,1);
  assert.equal(notifications,1);
  assert.deepEqual(t.telemetryHealth(),{available:false,collectionFailures:1});
 });
}
