import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openTaskStore} from '../src/core/maestro-task-store.js';
import {createTaskManager} from '../src/core/maestro-task-manager.js';
import {createAgentAdapter} from '../src/core/maestro-agent-adapter.js';
test('restart reconciles verified completion without duplicate claim',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-chain-')),filename=join(dir,'tasks.sqlite');
 const scope={tenantId:'t',projectId:'p',runId:'r',key:'k'};
 let store,lookups=0;
 const adapter=createAgentAdapter({agent:'architecte',transport:{lookup:async s=>{lookups++;return {...s,receipt:'fixture-proof',outcome:'completed'};}},verifyReceipt:async e=>e.receipt==='fixture-proof'});
 const manager=()=>createTaskManager({store,adapters:{architecte:adapter},authorize:async()=>true});
 try{
 store=openTaskStore({filename});store.register({...scope,agent:'architecte'});
 assert.equal((await manager().advance(scope)).action,'claimed');
 store.close();store=null;
 store=openTaskStore({filename});
 assert.equal((await manager().advance(scope)).action,'confirm');
 assert.equal(store.read(scope).state,'completed');
 assert.equal((await manager().advance(scope)).action,'skip');
 assert.equal(lookups,1);
 assert.equal(store.history(scope).length,3);
 }finally{store?.close();rmSync(dir,{recursive:true,force:true});}
});
