import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createAnomalyHttpTransport} from '../src/core/maestro-anomaly-http-transport.js';
test('HTTPS transport uses authenticated bounded requests without redirects or retries',async()=>{
 const calls=[];let response;
 const transport=createAnomalyHttpTransport({baseUrl:'https://agent.example/v1',token:'fixture',fetchImpl:async(url,options)=>{calls.push({url:String(url),options});return response;}});
 const claim={idempotencyKey:'fixture'};
 response=new Response(null,{status:202});await transport.submit(claim);
 assert.equal(calls[0].url,'https://agent.example/v1/submit');
 assert.equal(calls[0].options.headers.Authorization,'Bearer fixture');
 assert.equal(calls[0].options.redirect,'error');assert.equal(calls[0].options.method,'POST');
 assert.deepEqual(JSON.parse(calls[0].options.body),claim);
 assert.ok(calls[0].options.signal instanceof AbortSignal);
 response=new Response(null,{status:204});assert.equal(await transport.lookup(claim),null);
 response=Response.json({receipt:'r'});assert.deepEqual(await transport.lookup(claim),{receipt:'r'});
 response=new Response('x'.repeat(65537));await assert.rejects(transport.lookup(claim),/EVIDENCE_TOO_LARGE/);
 response=new Response('invalid');await assert.rejects(transport.lookup(claim),SyntaxError);
 response=new Response(null,{status:503});await assert.rejects(transport.submit(claim),/AGENT_TRANSPORT_FAILED/);
 assert.equal(calls.length,6);
});
test('transport rejects insecure or malformed configuration',()=>{
 for(const config of [{baseUrl:'http://agent.example'},{baseUrl:'https://u:p@agent.example'},{baseUrl:'https://agent.example?q=x'},{token:'a b'},{timeoutMs:1}])assert.throws(()=>createAnomalyHttpTransport({baseUrl:'https://agent.example',token:'fixture',...config}),/INVALID_TRANSPORT_CONFIG/);
});
