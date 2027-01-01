import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openWorkflowJournal} from '../src/core/maestro-workflow-journal.js';
test('durable replay and current permissions',()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-workflow-'));
 const filename=join(dir,'workflow.sqlite');
 let allowed=true;
 const registry={can:()=>allowed};
 let store;
 const start={projectId:'p',runId:'r',eventId:'1',actor:'maestro',event:'start',evidence:'test'};
 try{
  store=openWorkflowJournal({filename,registry});
  store.register({projectId:'p',runId:'r'});
  assert.equal(store.transition(start).state,'testing');
  store.close();store=null;
  allowed=false;
  store=openWorkflowJournal({filename,registry});
  assert.equal(store.read('p','r').state,'testing');
  assert.equal(store.transition(start).history.length,1);
  assert.throws(()=>store.transition({...start,evidence:'different'}),/EVENT_CONFLICT/);
  const pass={...start,eventId:'2',actor:'eclaireur',event:'pass'};
  assert.throws(()=>store.transition(pass),/non autorisée/);
  assert.equal(store.read('p','r').history.length,1);
  allowed=true;
  assert.equal(store.transition(pass).state,'qualification');
  assert.throws(()=>store.read('other','r'),/UNKNOWN_RUN/);
 }finally{store?.close();rmSync(dir,{recursive:true,force:true});}
});
