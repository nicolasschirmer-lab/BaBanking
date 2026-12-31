import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openAnomalyActionStore} from '../src/core/maestro-anomaly-action-store.js';
test('anomaly action reservations survive restart and reject duplicate claims',()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-actions-')),filename=join(dir,'db');
 const e={tenantId:'t',projectId:'p',id:'a',version:0,status:'open',lifecycle:[]};
 let a=openAnomalyActionStore({filename,authorize:()=>true});
 const b=openAnomalyActionStore({filename,authorize:()=>true}),denied=openAnomalyActionStore({filename});
 try{
 assert.equal(denied.reserve(e).reason,'FORBIDDEN');assert.equal(a.list(e).length,0);
 assert.equal(a.reserve(e).action,'reserved');assert.equal(b.reserve(e).reason,'ALREADY_RESERVED');
 assert.equal(a.reserve({...e,status:'closed'}).action,'skip');
 assert.equal(b.reserve({...e,tenantId:'other'}).action,'reserved');
 assert.equal(b.reserve({...e,projectId:'other'}).action,'reserved');
 a.close();a=openAnomalyActionStore({filename,authorize:()=>true});
 assert.equal(a.reserve(e).reason,'ALREADY_RESERVED');
 assert.equal(a.list(e).length,1);assert.equal(a.list(e)[0].agent,'architecte');
 assert.equal(a.reserve({...e,version:1,status:'diagnosing'}).action,'reserved');
 assert.equal(a.list(e).length,2);
 }finally{denied.close();b.close();a.close();rmSync(dir,{recursive:true,force:true});}
});
