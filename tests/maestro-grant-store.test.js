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

test('audit history is scoped, authorized and paginated',()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-audit-'));
 const store=openGrantStore({filename:join(dir,'db'),authorize:x=>x.actor==='admin'||(x.actor==='auditor'&&x.operation==='audit:read'&&x.tenantId==='t'&&x.projectId==='p')});
 const g={userId:'u',tenantId:'t',projectId:'p',action:'dashboard:read'};
 try{
 store.grant('admin',g);store.grant('admin',{...g,projectId:'other'});store.grant('admin',{...g,tenantId:'other'});store.revoke('admin',g);
 assert.throws(()=>store.history('guest',g),/FORBIDDEN/);
 assert.throws(()=>store.history('auditor',{...g,projectId:'other'}),/FORBIDDEN/);
 assert.throws(()=>store.history('auditor',{...g,tenantId:'other'}),/FORBIDDEN/);
 assert.throws(()=>store.history('auditor',g,{limit:501}),/INVALID_SCOPE/);
 const first=store.history('auditor',g,{limit:1});assert.equal(first.length,1);assert.equal(first[0].operation,'grant');
 const next=store.history('auditor',g,{after:first[0].seq});assert.equal(next.length,1);assert.equal(next[0].operation,'revoke');assert.deepEqual(next[0].grant,g);
 assert.deepEqual(store.history('auditor',g,{after:next[0].seq}),[]);
 }finally{store.close();rmSync(dir,{recursive:true,force:true});}
});
