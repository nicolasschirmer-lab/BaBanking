import {test} from 'node:test';
import assert from 'node:assert/strict';
import {executeReservedWork} from '../src/core/maestro-execution-controller.js';
test('legacy lease-only execution is refused before runner start',async()=>{
 let starts=0;
 await assert.rejects(executeReservedWork({reservation:{status:'reserved',id:'w',lease:{token:'42',workId:'w'}},leases:{mode:'postgres',release:async()=>true},authorize:async()=>true,runner:{start:async()=>{starts++;},waitForStop:async()=>{},verifyStop:async()=>true}}),TypeError);
 assert.equal(starts,0);
});
