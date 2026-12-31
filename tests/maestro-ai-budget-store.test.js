import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openAiBudgetStore} from '../src/core/maestro-ai-budget-store.js';
test('budget reservations fail closed and persist across connections and restart',()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-budget-')),filename=join(dir,'db'),scope={tenantId:'t',projectId:'p',period:'2027-01'};
 let a,b,deny=false;
 const open=()=>openAiBudgetStore({filename,authorize:p=>!deny&&p.tenantId==='t'});
 try{a=open();b=open();
 assert.equal(a.reserve(scope,'zero',1).approved,false);
 a.setCeiling(scope,1000);assert.equal(a.reserve(scope,'first',700).approved,true);
 assert.equal(b.reserve(scope,'second',400).approved,false);assert.equal(b.reserve(scope,'first',700).approved,false);
 assert.equal(b.settle(scope,'first',701),false);assert.equal(b.settle(scope,'first',500),true);assert.equal(a.settle(scope,'first',0),false);
 assert.equal(b.reserve(scope,'second',400).approved,true);assert.deepEqual(a.status(scope),{ceiling:1000,committed:900,remaining:100});
 assert.throws(()=>a.setCeiling(scope,899),/BELOW_COMMITTED_USAGE/);
 assert.equal(a.reserve({...scope,projectId:'other'},'first',1).approved,false);
 assert.equal(a.reserve({...scope,period:'2027-02'},'first',1).approved,false);
 assert.throws(()=>a.status({...scope,tenantId:'foreign'}),/FORBIDDEN/);
 assert.throws(()=>a.status({...scope,period:'2027-13'}),/FORBIDDEN/);
 deny=true;assert.throws(()=>a.reserve(scope,'third',1),/FORBIDDEN/);deny=false;
 a.close();a=null;b.close();b=null;a=open();assert.deepEqual(a.status(scope),{ceiling:1000,committed:900,remaining:100});assert.equal(a.reserve(scope,'third',101).approved,false);
 }finally{a?.close();b?.close();rmSync(dir,{recursive:true,force:true});}
});
