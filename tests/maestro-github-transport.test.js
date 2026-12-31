import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGithubTransport} from '../src/core/maestro-github-transport.js';
test('only configured feature workflows receive scoped requests',async()=>{
 const calls=[],client={dispatch:async x=>calls.push(x),lookupReceipt:async x=>x.task};
 const config={client,repository:'owner/repo',ref:'feature/maestro',workflows:{architecte:'audit.yml'}};
 const transport=createGithubTransport(config);
 const s={tenantId:'t',projectId:'p',runId:'r',key:'k',agent:'architecte',idempotencyKey:JSON.stringify(['t','p','r','k'])};
 await transport.submit(s);
 assert.equal(calls[0].workflow,'audit.yml');
 assert.equal(JSON.parse(calls[0].inputs.maestro_task).key,'k');
 assert.equal((await transport.lookup(s)).agent,'architecte');
 await assert.rejects(transport.submit({...s,agent:'sentinelle'}),/INVALID_SCOPE/);
 await assert.rejects(transport.submit({...s,idempotencyKey:'bad'}),/INVALID_IDEMPOTENCY_KEY/);
 assert.throws(()=>createGithubTransport({...config,ref:'main'}),/INVALID_TRANSPORT/);
 assert.equal(calls.length,1);
});
