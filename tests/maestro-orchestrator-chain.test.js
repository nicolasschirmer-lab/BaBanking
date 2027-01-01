import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openTaskStore} from '../src/core/maestro-task-store.js';
import {createMaestroOrchestrator} from '../src/core/maestro-orchestrator.js';
function zip(data){
 const n=Buffer.from('maestro-receipt.json'),l=Buffer.alloc(30),c=Buffer.alloc(46),e=Buffer.alloc(22);
 let crc=0xffffffff;for(const byte of data){crc^=byte;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}crc=(crc^0xffffffff)>>>0;
 l.writeUInt32LE(0x04034b50);l.writeUInt32LE(crc,14);l.writeUInt32LE(data.length,18);l.writeUInt32LE(data.length,22);l.writeUInt16LE(n.length,26);
 c.writeUInt32LE(0x02014b50);c.writeUInt32LE(crc,16);c.writeUInt32LE(data.length,20);c.writeUInt32LE(data.length,24);c.writeUInt16LE(n.length,28);
 e.writeUInt32LE(0x06054b50);e.writeUInt16LE(1,8);e.writeUInt16LE(1,10);e.writeUInt32LE(c.length+n.length,12);e.writeUInt32LE(l.length+n.length+data.length,16);
 return Buffer.concat([l,n,data,c,n,e]);
}

for(const verdict of ['success','failure'])test('durable orchestration with simulated GitHub '+verdict,async()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-chain-')),filename=join(dir,'db');
 const repository='owner/repo',ref='feature/maestro',commit='a'.repeat(40),task={tenantId:'t',projectId:'p',runId:'r',key:'k',agent:'sentinelle'};
 const run={id:123,repository:{full_name:repository},head_branch:ref,head_sha:commit,path:'.github/workflows/maestro-sentinelle.yml',event:'workflow_dispatch',status:'completed',conclusion:verdict};
 const archive=zip(Buffer.from(JSON.stringify({...task,attempt:1,githubRunId:'123',commit,controlResult:verdict})));
 let dispatched=0,store=openTaskStore({filename});
 const fetchImpl=async(url,o)=>{
 if(url.endsWith('/dispatches')){assert.equal(JSON.parse(JSON.parse(o.body).inputs.maestro_task).attempt,1);dispatched++;return new Response(null,{status:204});}
 if(url.includes('/runs?'))return Response.json({total_count:1,workflow_runs:[run]});
 if(url.includes('/runs/123/artifacts?'))return Response.json({total_count:1,artifacts:[{id:9,name:'maestro-receipt',expired:false,size_in_bytes:archive.length,workflow_run:{id:123}}]});
 if(url.endsWith('/artifacts/9/zip'))return new Response(null,{status:302,headers:{location:'https://example.blob.core.windows.net/receipt'}});
 if(url==='https://example.blob.core.windows.net/receipt')return new Response(archive);
 throw Error('UNEXPECTED_REQUEST');
 };
 const make=()=>createMaestroOrchestrator({store,authorize:()=>true,token:'fixture',repository,ref,fetchImpl});
 try{
 let orch=make();await orch.prepare(task,commit);assert.equal((await orch.advance(task)).reason,'SUBMISSION_ATTEMPTED');
 store.close();store=openTaskStore({filename});orch=make();
 assert.equal((await orch.advance(task)).action,'confirm');
 assert.equal((await orch.status(task)).quality,verdict==='success'?'GO':'NO_GO');
 store.close();store=openTaskStore({filename});orch=make();
 assert.equal((await orch.status(task)).quality,verdict==='success'?'GO':'NO_GO');
 assert.equal((await orch.advance(task)).action,'skip');assert.equal(dispatched,1);
 }finally{store.close();rmSync(dir,{recursive:true,force:true});}
});
