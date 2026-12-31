import test from 'node:test';
import assert from 'node:assert/strict';
import {readBoundedAgentJson} from '../src/core/maestro-bounded-agent-json.js';
test('bounded agent decoder accepts ordinary JSON',async()=>assert.deepEqual(await readBoundedAgentJson(new Response('{"ok":true}')),{ok:true}));
test('bounded agent decoder cancels oversized stream',async()=>{let cancelled=false;const stream=new ReadableStream({pull(c){c.enqueue(new Uint8Array(8));},cancel(){cancelled=true;}});await assert.rejects(readBoundedAgentJson(new Response(stream),4),/EVIDENCE_TOO_LARGE/);assert.equal(cancelled,true);});
test('bounded agent decoder rejects invalid UTF8',async()=>assert.rejects(readBoundedAgentJson(new Response(Uint8Array.of(255)))));
test('bounded agent decoder rejects malformed JSON',async()=>assert.rejects(readBoundedAgentJson(new Response('{'))));
test('bounded agent decoder rejects invalid limit and absent body',async()=>{await assert.rejects(readBoundedAgentJson(new Response('{}'),0),/INVALID_EVIDENCE_LIMIT/);await assert.rejects(readBoundedAgentJson(new Response(null)),/INVALID_EVIDENCE/);});
