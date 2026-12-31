// Durable workflow event journal. Trusted local host; no external execution.
import {DatabaseSync} from 'node:sqlite';
import {createWorkflow} from './maestro-workflow.js';
import {isAbsolute} from 'node:path';
import {lstatSync,openSync,closeSync,existsSync} from 'node:fs';
import {dirname} from 'node:path';
export function openWorkflowJournal({filename,registry}){
 if(!isAbsolute(filename)||typeof registry?.can!=='function')throw Error('INVALID_CONFIG');
 const dir=lstatSync(dirname(filename));
 if(!dir.isDirectory()||dir.isSymbolicLink()||(dir.mode&0o022))throw Error('PRIVATE_DIRECTORY_REQUIRED');
 if(!existsSync(filename))closeSync(openSync(filename,'wx',0o600));
 const file=lstatSync(filename);
 if(!file.isFile()||file.isSymbolicLink()||(file.mode&0o077))throw Error('PRIVATE_FILE_REQUIRED');
 const db=new DatabaseSync(filename);
 db.exec('PRAGMA busy_timeout=5000; PRAGMA synchronous=FULL; PRAGMA foreign_keys=ON; CREATE TABLE IF NOT EXISTS workflow_runs(project TEXT, run TEXT, max_repairs INTEGER NOT NULL, PRIMARY KEY(project,run)) STRICT; CREATE TABLE IF NOT EXISTS workflow_events(project TEXT, run TEXT, seq INTEGER, event_id TEXT NOT NULL, payload TEXT NOT NULL, PRIMARY KEY(project,run,seq), UNIQUE(project,run,event_id), FOREIGN KEY(project,run) REFERENCES workflow_runs(project,run)) STRICT;');
 const tx=fn=>{db.exec('BEGIN IMMEDIATE');try{const r=fn();db.exec('COMMIT');return r;}catch(e){db.exec('ROLLBACK');throw e;}};
 const historical={can:()=>true};
 function load(projectId,runId){
  const row=db.prepare('SELECT max_repairs FROM workflow_runs WHERE project=? AND run=?').get(projectId,runId);
  if(!row)throw Error('UNKNOWN_RUN');
  let replay=true;
  const engine=createWorkflow({projectId,runId,maxRepairs:row.max_repairs,registry:{can:(...args)=>(replay?historical:registry).can(...args)}});
  const rows=db.prepare('SELECT payload FROM workflow_events WHERE project=? AND run=? ORDER BY seq').all(projectId,runId);
  for(const row of rows)engine.transition(JSON.parse(row.payload));
  replay=false;
  return {engine,count:rows.length};
 }
 function register({projectId,runId,maxRepairs=3}){
  return tx(()=>{const engine=createWorkflow({projectId,runId,maxRepairs,registry});db.prepare('INSERT INTO workflow_runs VALUES(?,?,?)').run(projectId,runId,maxRepairs);return engine.snapshot();});
 }
 function transition(input){
  const {projectId,runId,eventId,actor,event,evidence}=input;
  const payload=JSON.stringify({projectId,runId,eventId,actor,event,evidence});
  return tx(()=>{
   const {engine,count}=load(projectId,runId);
   const prior=db.prepare('SELECT payload FROM workflow_events WHERE project=? AND run=? AND event_id=?').get(projectId,runId,eventId);
   if(prior){if(prior.payload!==payload)throw Error('EVENT_CONFLICT');return engine.snapshot();}
   const result=engine.transition(JSON.parse(payload));
   db.prepare('INSERT INTO workflow_events VALUES(?,?,?,?,?)').run(projectId,runId,count+1,eventId,payload);
   return result;
  });
 }
 return Object.freeze({register,transition,read:(projectId,runId)=>tx(()=>load(projectId,runId).engine.snapshot()),close:()=>db.close()});
}
