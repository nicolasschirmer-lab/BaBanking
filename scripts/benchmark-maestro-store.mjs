import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {performance} from 'node:perf_hooks';
import {openTaskStore} from '../src/core/maestro-task-store.js';
const dir=mkdtempSync(join(tmpdir(),'maestro-bench-'));
let store;
try{
 store=openTaskStore({filename:join(dir,'tasks.sqlite')});
 const n=1000;
 const scope=i=>({tenantId:'benchmark',projectId:'p',runId:'r',key:String(i),agent:'architecte'});
 function measure(name,fn){const start=performance.now();for(let i=0;i<n;i++)fn(i);const ms=performance.now()-start;return {name,operations:n,totalMs:ms,msPerOperation:ms/n};}
 const results=[measure('register',i=>store.register(scope(i))),measure('read',i=>store.read(scope(i))),measure('claim',i=>{if(!store.claim(scope(i),0))throw Error('CLAIM_FAILED');}),measure('history',i=>store.history(scope(i)))];
 console.log(JSON.stringify({node:process.version,platform:process.platform,results},null,2));
}finally{store?.close();rmSync(dir,{recursive:true,force:true});}
