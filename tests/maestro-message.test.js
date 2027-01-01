import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultRegistry} from '../src/core/maestro-registry.js';
import {createInbox,validateMessage} from '../src/core/maestro-message.js';
function setup(){const registry=defaultRegistry();for(const a of registry.list())registry.setAvailable(a.id,true);return {context:{projectId:'p',runId:'r',registry},m:{version:1,messageId:'m1',projectId:'p',runId:'r',correlationId:'c',sender:'maestro',recipient:'eclaireur',type:'start',payload:{suite:'regression'}}};}
test('valid envelope and independent copy',()=>{const {context,m}=setup();const copy=validateMessage(m,context);copy.payload.suite='other';assert.equal(m.payload.suite,'regression');});
test('reject cross-project, wrong route, version and unavailable agent',()=>{const {context,m}=setup();for(const patch of [{projectId:'other'},{runId:'other'},{recipient:'architecte'},{version:2},{type:'unknown'}])assert.throws(()=>validateMessage({...m,...patch},context));context.registry.setAvailable('eclaireur',false);assert.throws(()=>validateMessage(m,context));});
test('reject invalid payload and replay',()=>{const {context,m}=setup();assert.throws(()=>validateMessage({...m,payload:{x:Infinity}},context));assert.throws(()=>validateMessage({...m,payload:{x:'a'.repeat(65537)}},context));const inbox=createInbox(context);inbox.accept(m);assert.throws(()=>inbox.accept(m));});
