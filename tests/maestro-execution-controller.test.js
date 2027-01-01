import {test} from 'node:test';
import assert from 'node:assert/strict';
import {executeReservedWork} from '../src/core/maestro-execution-controller.js';
function fixture(){
 const calls=[];
 const lease={token:'42',workId:'a',agentId:'x',environmentId:'dev'};
 const args={reservation:{status:'reserved',id:'a',lease},authorize:async()=>true,runner:{start:async()=>{calls.push('start');return {id:'run1'};},waitForStop:async()=>({executionId:'run1',token:'42',workId:'a'}),verifyStop:async()=>true},leases:{mode:'postgres',release:async(...a)=>{calls.push(a);return true;}}};
 return {args,calls};
}
test('verified stop releases matching lease',async()=>{const {args,calls}=fixture();assert.equal((await executeReservedWork(args)).status,'stopped');assert.deepEqual(calls,['start',['42','a',{workerStopped:true}]]);});
test('authorization denial never starts or releases',async()=>{const {args,calls}=fixture();args.authorize=async()=>false;assert.equal((await executeReservedWork(args)).status,'authorization-denied');assert.deepEqual(calls,[]);});
test('unverified or mismatched stop retains lease',async()=>{for(const mismatch of [true,false]){const {args,calls}=fixture();if(mismatch)args.runner.waitForStop=async()=>({executionId:'other',token:'42',workId:'a'});else args.runner.verifyStop=async()=>false;assert.equal((await executeReservedWork(args)).status,'stop-unconfirmed');assert.deepEqual(calls,['start']);}});
test('runner failure never releases lease',async()=>{const {args,calls}=fixture();args.runner.waitForStop=async()=>{throw new Error('offline');};await assert.rejects(executeReservedWork(args),/offline/);assert.deepEqual(calls,['start']);});
test('release refusal requires reconciliation',async()=>{const {args}=fixture();args.leases.release=async()=>false;assert.equal((await executeReservedWork(args)).status,'release-unconfirmed');});
test('rejects nonpersistent lease boundary',async()=>{const {args,calls}=fixture();args.leases.mode='test-fixture';await assert.rejects(executeReservedWork(args),TypeError);assert.deepEqual(calls,[]);});
