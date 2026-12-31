import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openFallbackStore} from '../src/core/maestro-fallback-sqlite.js';
import {createFallbackCoordinator} from '../src/core/maestro-fallback-coordinator.js';
const scope={tenantId:'t',projectId:'p',runId:'r'};
const input={scope,items:[{id:'a',authorized:true,ready:true,dependencies:[]}],blockers:[],now:1,evidence:'decision'};
function setup(t){const dir=mkdtempSync(join(tmpdir(),'fallback-coord-'));const store=openFallbackStore(join(dir,'db'));t.after(()=>{store.close();rmSync(dir,{recursive:true,force:true});});return store;}
test('reservation precedes dispatch and completed task is not repeated',async t=>{const store=setup(t);let calls=0;const c=createFallbackCoordinator({store,authorize:()=>true,dispatch:s=>{calls++;assert.equal(store.list(scope)[0].status,'reserved');return {...s,status:'completed',evidence:'receipt'};}});assert.equal((await c.step(input)).status,'completed');assert.equal((await c.step(input)).status,'no-accessible-work');assert.equal(calls,1);});
test('authorization refusal does not reserve or dispatch',async t=>{const store=setup(t);const c=createFallbackCoordinator({store,authorize:(_s,action)=>action==='plan',dispatch:()=>assert.fail('dispatch')});await assert.rejects(c.step(input),/FORBIDDEN/);assert.deepEqual(store.list(scope),[]);});
test('unknown outcome prevents subsequent dispatch',async t=>{const store=setup(t);let calls=0;const c=createFallbackCoordinator({store,authorize:()=>true,dispatch:()=>{calls++;throw Error('interrupted');}});await assert.rejects(c.step(input),/interrupted/);assert.equal((await c.step(input)).status,'reconciliation-required');assert.equal(calls,1);});
test('foreign receipt is not accepted',async t=>{const store=setup(t);const c=createFallbackCoordinator({store,authorize:()=>true,dispatch:s=>({...s,tenantId:'foreign',status:'completed',evidence:'receipt'})});assert.equal((await c.step(input)).status,'reconciliation-required');assert.equal(store.list(scope)[0].status,'reserved');});
test('revocation after reservation prevents dispatch',async t=>{const store=setup(t);let checks=0;const c=createFallbackCoordinator({store,authorize:()=>++checks<3,dispatch:()=>assert.fail('dispatch')});assert.equal((await c.step(input)).status,'reconciliation-required');assert.equal(store.list(scope)[0].status,'reserved');});
