import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openAgentTelemetryStore} from '../src/core/maestro-agent-telemetry-store.js';
import {instrumentAgentTransport,summarizeAgentTelemetry} from '../src/core/maestro-agent-telemetry.js';
test('telemetry persists scoped bounded measurements without replay or secrets',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-telemetry-')),filename=join(dir,'db'),scope={tenantId:'t',projectId:'p'},at='2026-12-31T10:00:00Z';
 let allowed=true,store=openAgentTelemetryStore({filename,maxEvents:3,authorize:()=>allowed}),clock=0,calls=0;
 const transport=instrumentAgentTransport({agent:'architecte',clock:()=>clock+=10,now:()=>at,onEvent:e=>store.record(scope,e),transport:{submit:async()=>{calls++;},lookup:async()=>{calls++;if(calls===3)throw Error('secret');return null;}}});
 try{
 await transport.submit({token:'secret'});assert.equal(await transport.lookup({}),null);await assert.rejects(transport.lookup({}),/secret/);
 const rows=store.list(scope);assert.equal(rows.length,3);assert.ok(!JSON.stringify(rows).includes('secret'));
 const summary=summarizeAgentTelemetry(rows).find(x=>x.agent==='architecte');assert.equal(summary.communications,3);assert.equal(summary.errors,1);assert.equal(summary.communicationSuccessRate,2/3);assert.equal(summary.meanResponseMs,10);
 assert.deepEqual(store.list({...scope,tenantId:'other'}),[]);
 allowed=false;assert.throws(()=>store.list(scope),/FORBIDDEN/);await transport.submit({});assert.equal(calls,4);allowed=true;
 await transport.submit({});assert.equal(store.list(scope).length,3);assert.equal(calls,5);
 store.close();store=openAgentTelemetryStore({filename,maxEvents:3,authorize:()=>true});assert.equal(store.list(scope).length,3);
 assert.throws(()=>store.record(scope,{agent:'unknown'}),/INVALID_TELEMETRY/);
 }finally{store.close();rmSync(dir,{recursive:true,force:true});}
});
