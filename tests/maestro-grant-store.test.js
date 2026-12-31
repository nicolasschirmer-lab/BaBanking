import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {openGrantStore} from '../src/core/maestro-grant-store.js';
test('grants survive restart and audit records only authorized changes',()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-grants-')),filename=join(dir,'db');
 const open=()=>openGrantStore({filename,authorize:x=>x.actor==='admin'&&x.tenantId==='t',now:()=>123});
 const g={userId:'u',tenantId:'t',projectId:'p',action:'dashboard:read'};
 let store=open();
 try{
 assert.throws(()=>store.grant('guest',g),/FORBIDDEN/);
 assert.throws(()=>store.grant('admin',{...g,tenantId:'other'}),/FORBIDDEN/);
 assert.equal(store.grant('admin',g),true);assert.equal(store.grant('admin',g),false);
 store.close();store=open();assert.deepEqual(store.findGrants(g),[g]);
 assert.deepEqual(store.findGrants({...g,projectId:'other'}),[]);
 assert.equal(store.revoke('admin',g),true);assert.equal(store.revoke('admin',g),false);
 store.close();store=open();assert.deepEqual(store.findGrants(g),[]);
 const db=new DatabaseSync(filename,{readOnly:true});try{assert.deepEqual(db.prepare('SELECT operation,actor,at FROM grant_audit ORDER BY seq').all().map(x=>({...x})),[{operation:'grant',actor:'admin',at:123},{operation:'revoke',actor:'admin',at:123}]);}finally{db.close();}
 }finally{store.close();rmSync(dir,{recursive:true,force:true});}
});
