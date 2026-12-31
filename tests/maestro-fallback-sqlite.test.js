import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openFallbackStore} from '../src/core/maestro-fallback-sqlite.js';
import {classifyFallbackRecovery} from '../src/core/maestro-fallback-recovery.js';
const s={tenantId:'t',projectId:'p',runId:'r'};
function fixture(t){const dir=mkdtempSync(join(tmpdir(),'fallback-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));return join(dir,'fallback.db');}
test('reservation survives reopening and requires reconciliation',t=>{const f=fixture(t);let db=openFallbackStore(f);try{assert.equal(db.reserve(s,'a','proof'),true);}finally{db.close();}db=openFallbackStore(f);try{assert.equal(db.reserve(s,'a','again'),false);assert.equal(classifyFallbackRecovery({...s,records:db.list(s)}).status,'reconciliation-required');}finally{db.close();}});
test('two connections cannot reserve same task',t=>{const f=fixture(t),a=openFallbackStore(f),b=openFallbackStore(f);try{assert.equal(a.reserve(s,'a','proof'),true);assert.equal(b.reserve(s,'a','proof'),false);}finally{b.close();a.close();}});
test('terminal outcome cannot be overwritten and tenant is isolated',t=>{const db=openFallbackStore(fixture(t));try{db.reserve(s,'a','proof');assert.equal(db.finalize({...s,tenantId:'other'},'a','completed','proof'),false);assert.equal(db.finalize(s,'a','completed','receipt'),true);assert.equal(db.finalize(s,'a','failed','other'),false);assert.equal(db.list(s)[0].status,'completed');assert.deepEqual(db.list({...s,tenantId:'other'}),[]);}finally{db.close();}});

test('different tasks cannot hold unresolved reservations in same run',t=>{const f=fixture(t),a=openFallbackStore(f),b=openFallbackStore(f);try{assert.equal(a.reserve(s,'a','proof'),true);assert.equal(b.reserve(s,'b','proof'),false);assert.equal(b.reserve({...s,runId:'other'},'b','proof'),true);assert.equal(a.finalize(s,'a','completed','receipt'),true);assert.equal(b.reserve(s,'b','proof'),true);}finally{b.close();a.close();}});

test('atomic attempt budget survives stale planning and database reopening',t=>{const f=fixture(t),a=openFallbackStore(f),b=openFallbackStore(f);try{assert.equal(b.list(s).length,0);assert.equal(a.reserve(s,'a','proof',1),true);assert.equal(a.finalize(s,'a','completed','receipt'),true);assert.equal(b.reserve(s,'b','stale plan',1),false);assert.equal(b.reserve({...s,runId:'other'},'b','proof',1),true);}finally{b.close();a.close();}const reopened=openFallbackStore(f);try{assert.equal(reopened.reserve(s,'c','proof',1),false);assert.equal(reopened.list(s).length,1);assert.throws(()=>reopened.reserve(s,'c','proof',0),/INVALID_BUDGET/);}finally{reopened.close();}});
