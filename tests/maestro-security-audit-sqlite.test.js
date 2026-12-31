import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {createSecurityAuditStore} from '../src/core/maestro-security-audit-sqlite.js';
test('security denial journal persists only allowlisted metadata',()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-denials-')),file=join(dir,'audit.sqlite');
 try{
 const event={eventId:'12345678-1234-1234-1234-123456789abc',timestamp:'2026-12-31T12:00:00.000Z',operation:'anomaly:read',status:403,reason:'FORBIDDEN'};
 const store=createSecurityAuditStore(file);
 try{store.append({...event,token:'synthetic-secret'});assert.throws(()=>store.append(event));assert.throws(()=>store.append({...event,status:200}),/INVALID_SECURITY_EVENT/);assert.throws(()=>store.append({...event,reason:'synthetic-secret'}),/INVALID_SECURITY_EVENT/);}finally{store.close();}
 const db=new DatabaseSync(file);try{const rows=db.prepare('SELECT * FROM security_denials').all();assert.equal(rows.length,1);assert.equal(rows[0].reason,'FORBIDDEN');assert.equal(rows[0].event_id,event.eventId);assert.ok(!JSON.stringify(rows).includes('synthetic-secret'));}finally{db.close();}
 }finally{rmSync(dir,{recursive:true,force:true});}
});
