import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
import {openFallbackStore} from '../src/core/maestro-fallback-sqlite.js';
const moduleUrl=new URL('../src/core/maestro-fallback-sqlite.js',import.meta.url).href;
test('independent processes cannot reserve different tasks in same run',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'fallback-multiprocess-')),filename=join(dir,'db'),scope={tenantId:'t',projectId:'p',runId:'r'};
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 openFallbackStore(filename).close();
 const code=`import {openFallbackStore} from ${JSON.stringify(moduleUrl)};const db=openFallbackStore(process.argv[1]);process.stdin.once('data',()=>{try{console.log(db.reserve({tenantId:'t',projectId:'p',runId:'r'},process.argv[2],'proof',1));}finally{db.close();}});console.log('ready');`;
 function worker(id){const child=spawn(process.execPath,['--input-type=module','-e',code,filename,id],{stdio:['pipe','pipe','pipe']});let out='',err='';let readyResolve,readyReject;const ready=new Promise((r,j)=>{readyResolve=r;readyReject=j;});const done=new Promise((r,j)=>{child.stdout.on('data',d=>{out+=d;if(out.includes('ready'))readyResolve();});child.stderr.on('data',d=>err+=d);child.on('error',e=>{readyReject(e);j(e);});child.on('close',n=>{if(n!==0){const e=Error(err);readyReject(e);j(e);}else r(out.trim().split(String.fromCharCode(10)).at(-1).trim());});});return {child,ready,done};}
 const a=worker('a'),b=worker('b');
 try{await Promise.all([a.ready,b.ready]);a.child.stdin.end('go');b.child.stdin.end('go');assert.deepEqual((await Promise.all([a.done,b.done])).sort(),['false','true']);const db=openFallbackStore(filename);try{assert.equal(db.list(scope).length,1);}finally{db.close();}}finally{a.child.kill();b.child.kill();}
});
