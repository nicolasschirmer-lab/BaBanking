import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openFallbackStore} from '../src/core/maestro-fallback-sqlite.js';
import {encodeFallbackBinding,decodeFallbackBinding} from '../src/core/maestro-fallback-binding.js';
import {createFallbackReconciler} from '../src/core/maestro-fallback-reconcile.js';
const scope={tenantId:'t',projectId:'p',runId:'fallback'},task={...scope,id:'a'},target={tenantId:'t',projectId:'p',runId:'circuit',itemId:'a'};
const binding=encodeFallbackBinding(task,target),hash='a'.repeat(64);
function setup(t){const dir=mkdtempSync(join(tmpdir(),'fallback-reconcile-')),file=join(dir,'db');let store=openFallbackStore(file);store.reserve(scope,'a',binding);store.close();store=openFallbackStore(file);t.after(()=>{store.close();rmSync(dir,{recursive:true,force:true});});return store;}
test('binding round trip and foreign scope refusal',()=>{assert.deepEqual(decodeFallbackBinding(task,binding),target);assert.throws(()=>decodeFallbackBinding({...task,runId:'other'},binding));assert.throws(()=>decodeFallbackBinding(task,binding+' '));});
test('reopened reservation closes only from qualified circuit evidence',async t=>{const store=setup(t);const reconcile=createFallbackReconciler({store,authorize:()=>true,circuit:{get:s=>{assert.equal(s.runId,'circuit');return {...s,state:'closed',decision:{approved:true,decisionHash:hash}};}}});assert.deepEqual(await reconcile(scope),{status:'completed',id:'a'});assert.equal(store.list(scope)[0].status,'completed');assert.equal((await reconcile(scope)).status,'nothing-pending');});
test('active circuit remains reserved',async t=>{const store=setup(t);const reconcile=createFallbackReconciler({store,authorize:()=>true,circuit:{get:s=>({...s,state:'inflight'})}});assert.equal((await reconcile(scope)).status,'reconciliation-required');assert.equal(store.list(scope)[0].status,'reserved');});
test('revoked finalization permission preserves reservation',async t=>{const store=setup(t);const reconcile=createFallbackReconciler({store,authorize:(_s,action)=>action!=='finalize',circuit:{get:s=>({...s,state:'closed',decision:{approved:true,decisionHash:hash}})}});await assert.rejects(reconcile(scope),/FORBIDDEN/);assert.equal(store.list(scope)[0].status,'reserved');});
