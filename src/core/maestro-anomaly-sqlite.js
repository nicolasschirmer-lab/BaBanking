// MAE-029 — private local SQLite repository, Node 24+. Trusted host only.
// Snapshot versions and immutable task receipts. No network or authentication here.
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {isAbsolute,dirname} from 'node:path';
import {lstatSync,openSync,closeSync,existsSync} from 'node:fs';
import {validateAnomalies} from './anomaly-registry.js';
const APP=1296123185,MAX=4_000_000;
const validId=v=>typeof v==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(v);
const count=v=>Number.isSafeInteger(v)&&v>=0;
const digest=(...parts)=>createHash('sha256').update(JSON.stringify(parts)).digest('hex');
const fail=(ok,code)=>{if(!ok)throw Error(code);};
function scope(s){fail(validId(s?.tenantId)&&validId(s?.projectId),'INVALID_SCOPE');return [s.tenantId,s.projectId];}
function serialize(v){
 const seen=new Set();
 function jsonOnly(x,depth=0){
  fail(depth<=100,'INVALID_JSON');
  if(x===null||typeof x==='string'||typeof x==='boolean'||typeof x==='number'&&Number.isFinite(x))return;
  fail(typeof x==='object'&&x!==null&&!seen.has(x)&&(Array.isArray(x)||Object.getPrototypeOf(x)===Object.prototype||Object.getPrototypeOf(x)===null),'INVALID_JSON');
  seen.add(x);
  if(Array.isArray(x)){for(let i=0;i<x.length;i++){fail(Object.hasOwn(x,i),'INVALID_JSON');jsonOnly(x[i],depth+1);}}
  else for(const val of Object.values(x))jsonOnly(val,depth+1);
  seen.delete(x);
 }
 jsonOnly(v);
 const text=JSON.stringify(v);
 fail(typeof text==='string'&&Buffer.byteLength(text)<=MAX,'PAYLOAD_TOO_LARGE');
 // Store only plain JSON, not silently coerced values or cyclic objects.
 JSON.parse(text);
 return text;
}
function validate(s,p,runs){
 fail(p?.id===s.projectId&&Array.isArray(runs)&&new Set(runs.map(r=>r?.runId)).size===runs.length,'INVALID_RECORD');
 validateAnomalies(p);
 for(const r of runs){
  fail(r&&r.tenantId===s.tenantId&&r.projectId===s.projectId&&validId(r.runId)&&typeof r.anomalyId==='string'&&typeof r.ref==='string'&&['repair','replay','qualification','inflight','closed','blocked','rejected'].includes(r.state)&&count(r.attempts)&&count(r.maxAttempts)&&r.maxAttempts>=1&&r.maxAttempts<=5&&r.attempts<=r.maxAttempts&&r.productionAuthorized===false&&Array.isArray(r.history)&&r.history.length>0&&Array.isArray(r.attemptRecords),'INVALID_RUN');
  fail(new Set(['maestro','architecte','eclaireur','sentinelle'].map(k=>r.roles?.[k])).size===4&&['maestro','architecte','eclaireur','sentinelle'].every(k=>validId(r.roles[k])),'INVALID_ROLES');
  if(r.state==='inflight')fail(r.task&&['repair','replay','qualification'].includes(r.task.phase)&&r.task.key===[...scope(s),r.runId,r.task.phase,r.attempts].join('/')&&count(r.task.claimVersion)&&count(r.task.projectRevision),'INVALID_CLAIM');
  if(r.state==='closed')fail(r.decision?.approved===true&&r.decision.qualifier===r.roles.sentinelle,'INVALID_CLOSURE');
 }
}
export function openSqliteAnomalyStore({filename}={}){
 fail(typeof filename==='string'&&isAbsolute(filename),'PRIVATE_ABSOLUTE_PATH_REQUIRED');
 const parent=lstatSync(dirname(filename));
 fail(parent.isDirectory()&&!parent.isSymbolicLink()&&(parent.mode&0o022)===0,'PRIVATE_DIRECTORY_REQUIRED');
 const fresh=!existsSync(filename);
 if(fresh){const fd=openSync(filename,'wx',0o600);closeSync(fd);}
 const file=lstatSync(filename);
 fail(file.isFile()&&!file.isSymbolicLink()&&(file.mode&0o077)===0,'PRIVATE_FILE_REQUIRED');
 const db=new DatabaseSync(filename);
 let closed=false;
 const tx=fn=>{db.exec('BEGIN IMMEDIATE');try{const result=fn();db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}};
 try{
  db.exec('PRAGMA busy_timeout=5000; PRAGMA trusted_schema=OFF; PRAGMA foreign_keys=ON;');
  if(fresh)tx(()=>{
   db.exec(`PRAGMA application_id=${APP}; PRAGMA user_version=1;
   CREATE TABLE snapshots(tenant TEXT NOT NULL,project TEXT NOT NULL,version INTEGER NOT NULL CHECK(version>=0),payload TEXT NOT NULL,digest TEXT NOT NULL CHECK(length(digest)=64),previous TEXT NOT NULL,PRIMARY KEY(tenant,project,version)) STRICT;
   CREATE TABLE receipts(tenant TEXT NOT NULL,project TEXT NOT NULL,run TEXT NOT NULL,task TEXT NOT NULL,claim_version INTEGER NOT NULL,payload TEXT NOT NULL,digest TEXT NOT NULL CHECK(length(digest)=64),PRIMARY KEY(tenant,project,run,task),FOREIGN KEY(tenant,project,claim_version) REFERENCES snapshots(tenant,project,version)) STRICT;`);
  });
  fail(db.prepare('PRAGMA application_id').get().application_id===APP&&db.prepare('PRAGMA user_version').get().user_version===1,'UNKNOWN_DATABASE');
  db.exec('PRAGMA journal_mode=DELETE; PRAGMA synchronous=FULL;');
 }catch(e){db.close();throw e;}
 const current=db.prepare('SELECT * FROM snapshots WHERE tenant=? AND project=? ORDER BY version DESC LIMIT 1');
 const snapshot=db.prepare('SELECT * FROM snapshots WHERE tenant=? AND project=? AND version=?');
 const insert=db.prepare('INSERT INTO snapshots(tenant,project,version,payload,digest,previous) VALUES(?,?,?,?,?,?)');
 const receipt=db.prepare('SELECT * FROM receipts WHERE tenant=? AND project=? AND run=? AND task=?');
 const insertReceipt=db.prepare('INSERT INTO receipts(tenant,project,run,task,claim_version,payload,digest) VALUES(?,?,?,?,?,?,?)');
 function decode(row){
  fail(row&&count(row.version)&&row.digest===digest(row.tenant,row.project,row.version,row.previous,row.payload),'SNAPSHOT_INTEGRITY');
  const data=JSON.parse(row.payload);
  validate({tenantId:row.tenant,projectId:row.project},data.project,data.runs);
  return {version:row.version,...data};
 }
 function read(s){const row=current.get(...scope(s));fail(row,'UNKNOWN_SCOPE');return decode(row);}
 function putSnapshot(s,version,project,runs,previous){
  validate(s,project,runs);const payload=serialize({project,runs});const parts=[...scope(s),version,previous,payload];
  insert.run(...scope(s),version,payload,digest(...parts),previous);
  return decode(snapshot.get(...scope(s),version));
 }
 function register({tenantId,projectId,project}){
  const s={tenantId,projectId};return tx(()=>{
   fail(!current.get(...scope(s)),'DUPLICATE_PROJECT');return putSnapshot(s,0,project,[],'');
  });
 }
 function compareAndSwap(s){
  const {expectedVersion,project,runs}=s;
  return tx(()=>{
   const row=current.get(...scope(s));fail(row&&row.version===expectedVersion,'STALE_RECORD');
   const old=decode(row);fail(count(expectedVersion+1)&&(project.qualityRevision??0)>=(old.project.qualityRevision??0),'INVALID_REVISION');
   return putSnapshot(s,expectedVersion+1,project,runs,row.digest);
  });
 }
 function receiptKey(s){
  fail(validId(s.runId)&&typeof s.taskKey==='string'&&s.taskKey.length<=300,'INVALID_TASK');
  return [...scope(s),s.runId,s.taskKey];
 }
 function decodeReceipt(r){
  fail(r.digest===digest(r.tenant,r.project,r.run,r.task,r.claim_version,r.payload),'RECEIPT_INTEGRITY');
  const result=JSON.parse(r.payload);fail(result?.taskKey===r.task,'INVALID_RECEIPT');
  return {claimVersion:r.claim_version,result};
 }
 function readReceipt(s){const r=receipt.get(...receiptKey(s));return r?decodeReceipt(r):null;}
 function recordReceipt(s){
  const key=receiptKey(s);fail(s.result?.taskKey===s.taskKey,'INVALID_TASK_RESULT');
  const payload=serialize(s.result);
  return tx(()=>{
   const prior=receipt.get(...key);
   if(prior){decodeReceipt(prior);fail(prior.payload===payload,'RECEIPT_CONFLICT');return decodeReceipt(prior);}
   const rec=read(s),run=rec.runs.find(x=>x.runId===s.runId);
   fail(run?.state==='inflight'&&run.task.key===s.taskKey&&rec.version===run.task.claimVersion&&(rec.project.qualityRevision??0)===run.task.projectRevision,'CLAIM_NOT_CURRENT');
   const version=run.task.claimVersion;
   insertReceipt.run(...key,version,payload,digest(...key,version,payload));
   return decodeReceipt(receipt.get(...key));
  });
 }
 function verify(){
  return tx(()=>{
   fail(db.prepare('PRAGMA integrity_check').all().every(x=>x.integrity_check==='ok')&&db.prepare('PRAGMA foreign_key_check').all().length===0,'SQLITE_INTEGRITY');
   let last=null,snapshots=0,projects=0,receipts=0;
   for(const row of db.prepare('SELECT * FROM snapshots ORDER BY tenant,project,version').iterate()){
    const data=decode(row),same=last?.tenant===row.tenant&&last?.project===row.project;
    fail(same?row.version===last.version+1&&row.previous===last.digest&&(data.project.qualityRevision??0)>=last.revision:row.version===0&&row.previous==='','SNAPSHOT_CHAIN');
    if(!same)projects++;snapshots++;last={...row,revision:data.project.qualityRevision??0};
   }
   for(const row of db.prepare('SELECT * FROM receipts').iterate()){
    decodeReceipt(row);const record=decode(snapshot.get(row.tenant,row.project,row.claim_version));
    fail(record.runs.some(r=>r.runId===row.run&&r.state==='inflight'&&r.task?.key===row.task&&r.task.claimVersion===row.claim_version),'RECEIPT_WITHOUT_CLAIM');receipts++;
   }
   return {status:'INTEGRITY_OK',schemaVersion:1,projects,snapshots,receipts};
  });
 }
 return Object.freeze({register,read,compareAndSwap,recordReceipt,readReceipt,verify,close(){if(!closed){db.close();closed=true;}}});
}
