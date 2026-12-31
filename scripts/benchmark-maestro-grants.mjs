import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {performance} from 'node:perf_hooks';
import {openGrantStore} from '../src/core/maestro-grant-store.js';
const dir=mkdtempSync(join(tmpdir(),'maestro-grants-bench-'));
const store=openGrantStore({filename:join(dir,'db'),authorize:()=>true});
try{
 for(let i=0;i<2000;i++)store.grant('bench',{userId:'u'+i,tenantId:'t'+(i%10),projectId:'p'+(i%20),action:'dashboard:read'});
 for(const [name,fn] of [['lookup',i=>store.findGrants({userId:'u'+i,tenantId:'t'+(i%10),projectId:'p'+(i%20)})],['audit',i=>store.history('bench',{tenantId:'t'+(i%10),projectId:'p'+(i%20)},{limit:20})]]){
 const start=performance.now();for(let i=0;i<1000;i++)fn(i);const totalMs=performance.now()-start;console.log(JSON.stringify({name,rows:2000,operations:1000,totalMs,msPerOperation:totalMs/1000}));
 }
}finally{store.close();rmSync(dir,{recursive:true,force:true});}

// Indexed schema comparison: identical workload.

// Lookup-only index comparison.
