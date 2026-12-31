import test from 'node:test';
import assert from 'node:assert/strict';
import {createInventory} from '../src/core/maestro-inventory.js';
const entry={tenantId:'t',installationId:'i',version:'1.0',platform:'linux',reportedAt:10};
const query={tenantId:'t',nowMs:20,staleAfterMs:30,targetVersion:'1.0'};
test('register and update installation',()=>{const i=createInventory({tenantId:'t'});i.report(entry);assert.equal(i.list(query)[0].versionStatus,'target');i.report({...entry,version:'1.1',reportedAt:15});assert.equal(i.list(query)[0].versionStatus,'different');});
test('reject cross tenant and replay',()=>{const i=createInventory({tenantId:'t'});i.report(entry);assert.throws(()=>i.report(entry));assert.throws(()=>i.report({...entry,tenantId:'other'}));assert.throws(()=>i.list({...query,tenantId:'other'}));});
test('stale and future reports distinguished',()=>{const i=createInventory({tenantId:'t'});i.report(entry);assert.equal(i.list({...query,nowMs:40})[0].status,'stale');assert.equal(i.list({...query,nowMs:5})[0].status,'unknown');});
test('private fields excluded and snapshots isolated',()=>{const i=createInventory({tenantId:'t'});i.report({...entry,secret:'private'});const r=i.list(query)[0];assert.equal(r.secret,undefined);r.version='bad';assert.equal(i.list(query)[0].version,'1.0');});
