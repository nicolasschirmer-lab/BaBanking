import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openUserStore} from '../src/core/maestro-user-store.js';
test('user mappings persist and administrative operations are scoped',()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-users-')),filename=join(dir,'db');
 const open=()=>openUserStore({filename,authorize:x=>x.actor==='admin'&&x.tenantId==='t'});
 const u={issuer:'trusted',subject:'subject',id:'u',tenantId:'t'};
 let store=open();
 try{
 assert.equal(store.findUser(u),null);
 assert.throws(()=>store.register('guest',u),/FORBIDDEN/);
 assert.throws(()=>store.register('admin',{...u,tenantId:'other'}),/FORBIDDEN/);
 assert.deepEqual(store.register('admin',u),{...u,active:true});
 assert.throws(()=>store.register('admin',u),/IDENTITY_ALREADY_REGISTERED/);
 assert.throws(()=>store.register('admin',{...u,subject:'another'}));
 assert.throws(()=>store.setActive('guest',u,false),/FORBIDDEN/);
 assert.equal(store.setActive('admin',u,false).active,false);
 store.close();store=open();assert.deepEqual(store.findUser(u),{...u,active:false});
 assert.equal(store.setActive('admin',u,true).active,true);
 assert.equal(store.findUser({...u,issuer:'other'}),null);
 }finally{store.close();rmSync(dir,{recursive:true,force:true});}
});
