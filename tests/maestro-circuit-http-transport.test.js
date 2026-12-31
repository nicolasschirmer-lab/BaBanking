import test from 'node:test';
import assert from 'node:assert/strict';
import {createCircuitHttpTransport} from '../src/core/maestro-circuit-http-transport.js';
const config={url:'https://agent.example/tasks',token:'test-token'};
test('circuit transport sends task with bounded HTTPS options',async()=>{const t=createCircuitHttpTransport({...config,fetchImpl:async(url,opts)=>{assert.equal(url,config.url);assert.equal(opts.redirect,'error');assert.equal(opts.headers.Authorization,'Bearer test-token');assert.deepEqual(JSON.parse(opts.body),{id:'a'});return Response.json({ok:true})}});assert.deepEqual(await t.execute({id:'a'}),{ok:true})});
test('circuit transport rejects insecure endpoints',()=>{for(const url of ['http://agent.example','https://user:pass@agent.example','https://agent.example/?x=1'])assert.throws(()=>createCircuitHttpTransport({...config,url}),/INVALID_TRANSPORT_CONFIG/)});
test('circuit transport rejects oversized task before fetch',async()=>{let calls=0;const t=createCircuitHttpTransport({...config,fetchImpl:async()=>{calls++}});await assert.rejects(t.execute({x:'x'.repeat(65536)}),/TASK_TOO_LARGE/);assert.equal(calls,0)});
test('circuit transport rejects unsuccessful and non JSON responses',async()=>{for(const response of [new Response(null,{status:503}),new Response('{}')]){const t=createCircuitHttpTransport({...config,fetchImpl:async()=>response});await assert.rejects(t.execute({}),/AGENT_TRANSPORT_FAILED|INVALID_EVIDENCE/)}});
test('circuit transport rejects oversized response',async()=>{const t=createCircuitHttpTransport({...config,fetchImpl:async()=>Response.json({x:'x'.repeat(262144)})});await assert.rejects(t.execute({}),/EVIDENCE_TOO_LARGE/)});
