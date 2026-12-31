import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,appendFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openHistory} from '../src/core/maestro-history.js';
const event={tenantId:'t',projectId:'p',eventId:'e',runId:'r',actorId:'a',action:'test',evidenceRef:'report',timestamp:'2026-12-31T00:00:00Z',outcome:'success'};
function fixture(t){const dir=mkdtempSync(join(tmpdir(),'maestro-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));return {file:join(dir,'history.jsonl'),tenantId:'t',projectId:'p'};}
test('history survives close and reopen',t=>{const c=fixture(t);let h=openHistory(c);h.append(event);h.close();h=openHistory(c);try{assert.equal(h.list()[0].eventId,'e');assert.equal(h.append({...event,eventId:'e2'}).sequence,2);}finally{h.close();}});
test('reject duplicate and cross tenant events',t=>{const h=openHistory(fixture(t));try{h.append(event);assert.throws(()=>h.append(event));assert.throws(()=>h.append({...event,eventId:'e2',tenantId:'other'}));}finally{h.close();}});
test('fail closed on incomplete journal',t=>{const c=fixture(t);const h=openHistory(c);h.append(event);h.close();appendFileSync(c.file,'broken');assert.throws(()=>openHistory(c));});
test('returned records isolated and closed handle denied',t=>{const h=openHistory(fixture(t));h.append({...event,secret:'ignored'});h.list()[0].action='changed';assert.equal(h.list()[0].action,'test');assert.equal(h.list()[0].secret,undefined);h.close();assert.throws(()=>h.list());});
