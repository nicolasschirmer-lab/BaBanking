import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {performance} from 'node:perf_hooks';
import {openWorkflowJournal} from '../src/core/maestro-workflow-journal.js';
const dir=mkdtempSync(join(tmpdir(),'maestro-journal-bench-'));
let journal;
try{
 journal=openWorkflowJournal({filename:join(dir,'journal.sqlite'),registry:{can:()=>true}});
 const results=[];
 for(const count of [0,1,2]){
  const projectId='p',runId='r'+count;
  journal.register({projectId,runId});
  if(count>=1)journal.transition({projectId,runId,eventId:'1',actor:'maestro',event:'start',evidence:'benchmark'});
  if(count>=2)journal.transition({projectId,runId,eventId:'2',actor:'eclaireur',event:'pass',evidence:'benchmark'});
  const operations=1000,start=performance.now();
  for(let i=0;i<operations;i++)journal.read(projectId,runId);
  const totalMs=performance.now()-start;
  results.push({events:count,operations,totalMs,msPerOperation:totalMs/operations});
 }
 console.log(JSON.stringify({node:process.version,platform:process.platform,results},null,2));
}finally{journal?.close();rmSync(dir,{recursive:true,force:true});}
