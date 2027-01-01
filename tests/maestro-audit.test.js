import test from 'node:test';
import assert from 'node:assert/strict';
import {createAuditJournal} from '../src/core/maestro-audit.js';
const context={tenantId:'t1',projectId:'p1',clock:()=> '2026-12-31T00:00:00Z'};
const event={eventId:'e1',tenantId:'t1',projectId:'p1',runId:'r1',actorId:'sentinelle',origin:'agent',action:'qualify',outcome:'success',evidenceRef:'test-report'};
test('ordered journal and run filtering',()=>{const j=createAuditJournal(context);assert.equal(j.append(event).sequence,1);assert.equal(j.append({...event,eventId:'e2',runId:'r2',origin:'delegated'}).sequence,2);assert.equal(j.list({runId:'r1'}).length,1);});
test('reject cross tenant, project and duplicate events',()=>{const j=createAuditJournal(context);j.append(event);for(const patch of [{},{eventId:'e2',tenantId:'t2'},{eventId:'e2',projectId:'p2'}])assert.throws(()=>j.append({...event,...patch}));assert.equal(j.list().length,1);});
test('snapshots cannot modify journal and extra payload not stored',()=>{const j=createAuditJournal(context);const e=j.append({...event,secret:'not stored'});e.action='changed';j.list()[0].outcome='failure';assert.equal(j.list()[0].action,'qualify');assert.equal(j.list()[0].outcome,'success');assert.equal(j.list()[0].secret,undefined);});
test('invalid origin, outcome, proof and clock rejected',()=>{const j=createAuditJournal(context);for(const patch of [{origin:'unknown'},{outcome:'unknown'},{evidenceRef:''}])assert.throws(()=>j.append({...event,...patch}));assert.throws(()=>createAuditJournal({...context,clock:()=>null}).append(event));});
