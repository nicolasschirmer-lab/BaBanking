import test from 'node:test';
import assert from 'node:assert/strict';
import {planRollout} from '../src/core/maestro-rollout.js';
const tenantId='tenant',release={id:'R',version:'2',fromVersions:['1'],platforms:['web'],signatureVerified:true,qualified:true};
const make=(n=1000)=>{
 const installations=Array.from({length:n},(_,i)=>({id:'i'+i,tenantId,version:'1',platform:'web',authorized:true,recoveryVerified:true}));
 const results=installations.slice(0,-1).map(i=>({tenantId,releaseId:'R',installationId:i.id,status:'passed'}));
 return {tenantId,release,installations,pilotId:'i0',results};
};
test('indexed rollout keeps progressive order with 1000 installations',()=>{
 const x=make();assert.deepEqual(planRollout(x),{state:'progressive',targets:['i999']});
 x.results.push({tenantId,releaseId:'R',installationId:'i999',status:'passed'});
 assert.deepEqual(planRollout(x),{state:'complete',targets:[]});
});
test('indexed eligibility does not admit unauthorized or mismatched installations',()=>{
 for(const patch of [{authorized:false},{recoveryVerified:false},{version:'2'},{platform:'other'}]){
  const x=make(3);Object.assign(x.installations[1],patch);assert.throws(()=>planRollout(x),/Résultat invalide/);
 }
});
test('duplicate or unknown results and out-of-scope tenant rejected',()=>{
 for(const patch of [{installationId:'i0'},{installationId:'unknown'},{tenantId:'other'}]){
  const x=make(3);Object.assign(x.results[1],patch);assert.throws(()=>planRollout(x),/Résultat invalide/);
 }
});
