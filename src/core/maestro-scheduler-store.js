import {openPrivateDatabase,transactionRunner} from './maestro-sqlite-policy.js';
export function openSchedulerStore({filename,authorize=()=>false,maxHistory=10000}){
 if(!Number.isSafeInteger(maxHistory)||maxHistory<1||maxHistory>100000)throw Error('INVALID_RETENTION');
 const db=openPrivateDatabase(filename),tx=transactionRunner(db);
 db.exec("CREATE TABLE IF NOT EXISTS scheduler_events(id INTEGER PRIMARY KEY,tenant TEXT NOT NULL,project TEXT NOT NULL,at TEXT NOT NULL,state TEXT NOT NULL,processed INTEGER,reason TEXT) STRICT");
 db.exec("CREATE INDEX IF NOT EXISTS scheduler_events_scope ON scheduler_events(tenant,project,id)");
 function guard(scope,action){
 if(!scope||!['tenantId','projectId'].every(k=>typeof scope[k]==='string'&&scope[k].trim()&&scope[k].length<=256))throw Error('INVALID_SCOPE');
 if(authorize({tenantId:scope.tenantId,projectId:scope.projectId,action})!==true)throw Error('FORBIDDEN');
 }
 function record(scope,event){
 guard(scope,'scheduler:record');
 if(!event||typeof event.at!=='string'||!Number.isFinite(Date.parse(event.at))||!['completed','failed','blocked'].includes(event.state))throw Error('INVALID_EVENT');
 const processed=event.state==='completed'?event.processed:null;
 if(event.state==='completed'&&(!Number.isSafeInteger(processed)||processed<0||processed>1000))throw Error('INVALID_EVENT');
 const reason=event.state==='failed'?'SCHEDULER_TICK_FAILED':event.state==='blocked'?'FORBIDDEN':null;
 return tx(()=>{
 const result=db.prepare('INSERT INTO scheduler_events(tenant,project,at,state,processed,reason) VALUES(?,?,?,?,?,?)').run(scope.tenantId,scope.projectId,new Date(event.at).toISOString(),event.state,processed,reason);
 db.prepare('DELETE FROM scheduler_events WHERE tenant=? AND project=? AND id NOT IN (SELECT id FROM scheduler_events WHERE tenant=? AND project=? ORDER BY id DESC LIMIT ?)').run(scope.tenantId,scope.projectId,scope.tenantId,scope.projectId,maxHistory);
 return Number(result.lastInsertRowid);
 });
 }
 function list(scope,{limit=100}={}){
 guard(scope,'scheduler:read');
 if(!Number.isSafeInteger(limit)||limit<1||limit>1000)throw Error('INVALID_LIMIT');
 return db.prepare('SELECT id,at,state,processed,reason FROM scheduler_events WHERE tenant=? AND project=? ORDER BY id DESC LIMIT ?').all(scope.tenantId,scope.projectId,limit);
 }
 return Object.freeze({record,list,close:()=>db.close()});
}
