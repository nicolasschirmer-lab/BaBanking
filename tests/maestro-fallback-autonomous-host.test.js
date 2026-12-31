import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openFallbackAutonomousHost} from '../src/core/maestro-fallback-autonomous-host.js';
test('host rechecks credentials before execution and skips revoked and foreign scopes',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'fallback-host-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const calls=[],checks=new Map(),timers=new Map();let seq=0;
 const host=openFallbackAutonomousHost({filename:join(dir,'db'),listScopes:()=>['a','b','c'].map(projectId=>({scope:{tenantId:'t',projectId,runId:'r'}})),credentialForScope:s=>s.projectId,onError:()=>assert.fail('unexpected cycle error'),clock:()=>1,schedule:fn=>{timers.set(++seq,fn);return seq;},cancel:id=>timers.delete(id),service:{resolveFallbackScope:({credential,projectId,runId})=>{const n=(checks.get(projectId)??0)+1;checks.set(projectId,n);if(projectId==='a'&&n>1)throw Error('FORBIDDEN');return {tenantId:projectId==='b'?'foreign':'t',projectId,runId};},executeFallback:({credential,scope,action})=>{calls.push([credential,scope.projectId,action]);return {status:'completed'};}}});
 try{assert.equal(host.start(),true);const [id,fn]=timers.entries().next().value;timers.delete(id);fn();await new Promise(r=>setImmediate(r));assert.deepEqual(calls,[['c','c','plan']]);assert.equal(checks.get('a'),2);assert.equal(checks.get('b'),1);assert.equal(checks.get('c'),2);}finally{await host.close();}assert.equal(timers.size,0);
});
