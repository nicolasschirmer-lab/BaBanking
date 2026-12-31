import '@angular/compiler';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {deriveUiScope} from '../.test-build/ui-session.js';
const now=1000,cookie={tenantId:'tenant',projectId:'project',expiresAt:2000},bearer={...cookie,credential:'legacy-token'};
test('cookie mode does not fall back to bearer',()=>assert.equal(deriveUiScope('cookie',bearer,null,now),null));
test('bearer mode does not fall back to cookie',()=>assert.equal(deriveUiScope('bearer',null,cookie,now),null));
test('cookie scope never exposes bearer token',()=>{
 const scope=deriveUiScope('cookie',bearer,cookie,now);
 assert.deepEqual(scope,{tenantId:'tenant',projectId:'project',credential:{mode:'cookie'}});
 assert.equal(Object.isFrozen(scope.credential),true);
 assert.notEqual(scope.credential,deriveUiScope('cookie',bearer,cookie,now).credential);
});
test('explicit bearer mode uses only bearer session',()=>assert.deepEqual(deriveUiScope('bearer',bearer,{...cookie,projectId:'other'},now),{tenantId:'tenant',projectId:'project',credential:'legacy-token'}));
test('expired or invalid scopes remain disconnected',()=>{
 for(const value of [{...cookie,expiresAt:now},{...cookie,projectId:''},{...cookie,tenantId:' '}]){
  assert.equal(deriveUiScope('cookie',bearer,value,now),null);
 }
 assert.equal(deriveUiScope('bearer',{...bearer,credential:''},cookie,now),null);
});
