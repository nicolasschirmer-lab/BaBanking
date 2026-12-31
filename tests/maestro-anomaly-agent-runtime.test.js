import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createAnomalyAgentRuntime} from '../src/core/maestro-anomaly-agent-runtime.js';
test('configured agents use independent endpoints and credentials',async()=>{
 const calls=[];let allowed=true;
 const agents=createAnomalyAgentRuntime({config:{architecte:{baseUrl:'https://architecte.example/v1',token:'a-token'},sentinelle:{baseUrl:'https://sentinelle.example/v1',token:'s-token'}},authorize:()=>allowed,fetchImpl:async(url,options)=>{calls.push([String(url),options.headers.Authorization]);return new Response(null,{status:202});}});
 const claim=(agent,operation)=>({action:'claimed',tenantId:'t',projectId:'p',anomalyId:'a',expectedVersion:0,agent,operation,idempotencyKey:JSON.stringify(['t','p','a',0,operation])});
 await agents.architecte.submit(claim('architecte','diagnose'));
 await agents.sentinelle.submit(claim('sentinelle','qualify'));
 assert.deepEqual(calls,[['https://architecte.example/v1/submit','Bearer a-token'],['https://sentinelle.example/v1/submit','Bearer s-token']]);
 assert.equal(agents.eclaireur,undefined);assert.ok(Object.isFrozen(agents));
 await assert.rejects(agents.architecte.submit(claim('sentinelle','qualify')));
 allowed=false;await assert.rejects(agents.architecte.submit(claim('architecte','diagnose')));
 assert.equal(calls.length,2);
});
test('runtime rejects unknown agents and insecure endpoints',()=>{
 for(const config of [{unknown:{}},{architecte:{baseUrl:'http://agent.example',token:'x'}},null,[]])assert.throws(()=>createAnomalyAgentRuntime({config,authorize:()=>true}));
 assert.throws(()=>createAnomalyAgentRuntime({config:{}}));
});
