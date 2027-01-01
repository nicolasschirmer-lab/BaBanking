import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reconcileExecutionPage} from '../src/core/maestro-recovery-service.js';
function fixture(state='RUNNING'){
 const record={token:'42',workId:'w',executionId:'run',revision:2,state,leasePresent:true};
 const calls=[];
 const args={states:{mode:'postgres',pending:async()=>[record],transition:async(...a)=>{calls.push(['transition',...a]);return true;},release:async(...a)=>{calls.push(['release',...a]);return true;}},observer:{observe:async()=>({...record,state:'STOPPED'}),verify:async()=>true},authorize:async()=>true};
 return {args,calls};
}
test('verified stop confirms without immediate release',async()=>{const {args,calls}=fixture();assert.equal((await reconcileExecutionPage(args)).results[0].status,'stop-confirmed');assert.deepEqual(calls,[['transition','42',2,'STOPPED','run']]);});
test('confirmed stop releases on separate pass',async()=>{const {args,calls}=fixture('STOPPED');assert.equal((await reconcileExecutionPage(args)).results[0].status,'released');assert.deepEqual(calls,[['release','42',2,'run']]);});
test('unverified evidence prevents mutation',async()=>{const {args,calls}=fixture();args.observer.verify=async()=>false;assert.equal((await reconcileExecutionPage(args)).results[0].status,'HOLD');assert.deepEqual(calls,[]);});
test('denied authorization prevents observation and mutation',async()=>{const {args,calls}=fixture();args.authorize=async()=>false;args.observer.observe=async()=>{throw Error('unexpected');};assert.equal((await reconcileExecutionPage(args)).results[0].status,'authorization-denied');assert.deepEqual(calls,[]);});
test('revision conflict is not retried',async()=>{const {args}=fixture();let n=0;args.states.transition=async()=>{n++;return false;};assert.equal((await reconcileExecutionPage(args)).results[0].status,'state-conflict');assert.equal(n,1);});
test('observer failure retains reservation',async()=>{const {args,calls}=fixture();args.observer.observe=async()=>{throw Error('offline');};assert.equal((await reconcileExecutionPage(args)).results[0].status,'reconciliation-required');assert.deepEqual(calls,[]);});
