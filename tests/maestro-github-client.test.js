import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGithubClient} from '../src/core/maestro-github-client.js';
test('dispatch is restricted to configured GitHub targets',async()=>{
 const calls=[];
 const c=createGithubClient({token:'fixture',repository:'owner/repo',ref:'feature/maestro',workflows:['audit.yml'],lookupReceipt:async()=>null,fetchImpl:async(...a)=>{calls.push(a);return {status:204};}});
 const t={repository:'owner/repo',ref:'feature/maestro',workflow:'audit.yml',inputs:{maestro_task:'{}'}};
 await c.dispatch(t);
 assert.equal(calls[0][0],'https://api.github.com/repos/owner/repo/actions/workflows/audit.yml/dispatches');
 assert.equal(calls[0][1].redirect,'error');
 await assert.rejects(c.dispatch({...t,ref:'main'}),/FORBIDDEN_TARGET/);
 await assert.rejects(c.dispatch({...t,repository:'other/repo'}),/FORBIDDEN_TARGET/);
 assert.equal(calls.length,1);
});
