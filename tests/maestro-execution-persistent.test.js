import {test} from 'node:test';
import assert from 'node:assert/strict';
import {executePersistentWork} from '../src/core/maestro-execution-controller.js';
function fixture(){
 let registered=false,rev=0,starts=0,releases=0;
 const args={reservation:{status:'reserved',id:'w',lease:{token:'42',workId:'w'}},authorize:async()=>true,states:{mode:'postgres',register:async()=>{if(registered)return false;registered=true;return true;},transition:async(t,r)=>{if(r!==rev)return false;rev++;return true;},release:async(t,r)=>{if(r!==rev)return false;releases++;return true;}},runner:{start:async()=>{starts++;return {id:'run'};},waitForStop:async()=>({executionId:'run',token:'42',workId:'w'}),verifyStop:async()=>true}};
 return {args,counts:()=>[starts,releases]};
}
test('concurrent calls start once',async()=>{const {args,counts}=fixture();const results=await Promise.all([executePersistentWork(args),executePersistentWork(args)]);assert.deepEqual(results.map(r=>r.status).sort(),['registration-refused','stopped']);assert.deepEqual(counts(),[1,1]);});
test('failed claim never starts',async()=>{const {args,counts}=fixture();args.states.transition=async()=>false;assert.equal((await executePersistentWork(args)).status,'claim-refused');assert.deepEqual(counts(),[0,0]);});
test('unknown start outcome cannot be blindly retried',async()=>{const {args,counts}=fixture();args.runner.start=async()=>{throw new Error('unknown');};await assert.rejects(executePersistentWork(args),/unknown/);assert.equal((await executePersistentWork(args)).status,'registration-refused');assert.deepEqual(counts(),[0,0]);});
test('unverified stop retains resources',async()=>{const {args,counts}=fixture();args.runner.verifyStop=async()=>false;assert.equal((await executePersistentWork(args)).status,'stop-unconfirmed');assert.deepEqual(counts(),[1,0]);});
test('denied authorization prevents start',async()=>{const {args,counts}=fixture();args.authorize=async()=>false;assert.equal((await executePersistentWork(args)).status,'authorization-denied');assert.deepEqual(counts(),[0,0]);});
test('release refusal requires reconciliation',async()=>{const {args}=fixture();args.states.release=async()=>false;assert.equal((await executePersistentWork(args)).reconciliationRequired,true);});
