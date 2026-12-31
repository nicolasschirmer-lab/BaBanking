import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openGrantStore} from '../src/core/maestro-grant-store.js';
test('fallback grants persist, remain scoped, and can be revoked but not delegated',t=>{
 const dir=mkdtempSync(join(tmpdir(),'fallback-grants-')),filename=join(dir,'db');
 const options={filename,authorize:()=>true,isPrincipalActive:()=>true};
 const scope={userId:'u',tenantId:'t',projectId:'p'};
 const actions=['fallback:read','fallback:plan','fallback:execute','fallback:reconcile'];
 let store=openGrantStore(options);
 try{
 for(const action of actions)assert.equal(store.grant('admin',{...scope,action}),true);
 store.close();store=openGrantStore(options);
 assert.deepEqual(store.findGrants(scope).map(g=>g.action).sort(),[...actions].sort());
 assert.deepEqual(store.findGrants({...scope,projectId:'other'}),[]);
 for(const action of actions){assert.throws(()=>store.delegate('admin',{...scope,action,delegatorId:'v',expiresAt:Date.now()+10000}),/INVALID_DELEGATION/);assert.equal(store.revoke('admin',{...scope,action}),true);}
 assert.deepEqual(store.findGrants(scope),[]);
 }finally{store.close();rmSync(dir,{recursive:true,force:true});}
});
