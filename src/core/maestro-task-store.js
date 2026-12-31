import {TASK_SCOPE_FIELDS,validTaskScope} from './maestro-task-scope.js';
import {openPrivateDatabase,transactionRunner} from './maestro-sqlite-policy.js';
import {isAbsolute} from 'node:path';
const fields=TASK_SCOPE_FIELDS;
function keys(s){if(!validTaskScope(s,{maxLength:256}))throw Error('INVALID_SCOPE');return fields.map(k=>s[k]);}
export function openTaskStore({filename}){
 if(typeof filename!=='string'||!isAbsolute(filename))throw Error('INVALID_PATH');
 const db=openPrivateDatabase(filename);
 db.exec("PRAGMA busy_timeout=5000; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS tasks(tenant TEXT,project TEXT,run TEXT,key TEXT,agent TEXT NOT NULL,state TEXT NOT NULL,version INTEGER NOT NULL,receipt TEXT,PRIMARY KEY(tenant,project,run,key)) STRICT; CREATE TABLE IF NOT EXISTS task_history(tenant TEXT,project TEXT,run TEXT,key TEXT,version INTEGER,decision TEXT NOT NULL,PRIMARY KEY(tenant,project,run,key,version)) STRICT;");
 db.exec('CREATE TABLE IF NOT EXISTS task_commits(tenant TEXT,project TEXT,run TEXT,key TEXT,commit_sha TEXT NOT NULL,PRIMARY KEY(tenant,project,run,key)) STRICT;');
 db.exec("CREATE TABLE IF NOT EXISTS task_attempts(tenant TEXT,project TEXT,run TEXT,key TEXT,attempt INTEGER,claimed_at TEXT NOT NULL,state TEXT NOT NULL,receipt TEXT,PRIMARY KEY(tenant,project,run,key,attempt)) STRICT;");
 const where='tenant=? AND project=? AND run=? AND key=?';
 const tx=transactionRunner(db);
 function read(s){const r=db.prepare('SELECT * FROM tasks WHERE '+where).get(...keys(s));return r?{tenantId:r.tenant,projectId:r.project,runId:r.run,key:r.key,agent:r.agent,state:r.state,version:r.version,receipt:r.receipt}:null;}
 function log(s,v,d){db.prepare('INSERT INTO task_history VALUES(?,?,?,?,?,?)').run(...keys(s),v,JSON.stringify(d));}
 function register(s){if(!['architecte','eclaireur','sentinelle'].includes(s.agent))throw Error('INVALID_AGENT');return tx(()=>{db.prepare("INSERT INTO tasks VALUES(?,?,?,?,?,'pending',0,NULL)").run(...keys(s),s.agent);log(s,0,{action:'register'});return read(s);});}
 function claim(s,v){return tx(()=>{const r=db.prepare("UPDATE tasks SET state='running',version=version+1 WHERE "+where+" AND version=? AND state='pending'").run(...keys(s),v);if(!r.changes)return false;db.prepare("INSERT INTO task_attempts VALUES(?,?,?,?,?,?,'claimed',NULL)").run(...keys(s),v+1,new Date().toISOString());log(s,v+1,{action:'claim'});return true;});}
 function record(s,v,d){return tx(()=>{const old=read(s);if(!old||old.version!==v||!['running','reconcile'].includes(old.state))throw Error('STALE_RECORD');
 if(!['confirm','request_retry','block'].includes(d?.action))throw Error('INVALID_DECISION');
 if(d.action!=='block'&&(typeof d.receipt!=='string'||!d.receipt.trim()||['key','projectId','runId'].some(k=>d[k]!==s[k])))throw Error('INVALID_RECEIPT');
 const state=d.action==='confirm'?'completed':'reconcile';
 db.prepare('UPDATE tasks SET state=?,version=version+1,receipt=? WHERE '+where).run(state,d.receipt??null,...keys(s));db.prepare('UPDATE task_attempts SET state=?,receipt=? WHERE '+where+' AND attempt=(SELECT MAX(attempt) FROM task_attempts WHERE '+where+')').run(d.action,d.receipt??null,...keys(s),...keys(s));log(s,v+1,d);return read(s);});}
 function authorizeRetry(s,v,{actor,authorize}={}){
 if(typeof actor!=='string'||!actor.trim()||actor.length>256||typeof authorize!=='function')throw Error('FORBIDDEN');
 return tx(()=>{
 const old=read(s);
 if(!old||old.version!==v||old.state!=='reconcile')throw Error('STALE_RETRY');
 const row=db.prepare('SELECT decision FROM task_history WHERE '+where+' AND version=?').get(...keys(s),v);
 const decision=row?JSON.parse(row.decision):null;
 if(decision?.action!=='request_retry'||!old.receipt||decision.receipt!==old.receipt)throw Error('RETRY_EVIDENCE_REQUIRED');
 if(authorize({...old,actor,action:'retry',receipt:old.receipt})!==true)throw Error('FORBIDDEN');
 db.prepare("UPDATE tasks SET state='pending',version=version+1,receipt=NULL WHERE "+where).run(...keys(s));
 log(s,v+1,{action:'authorize_retry',actor,receipt:old.receipt});
 return read(s);
 });
 }
 function currentAttempt(s){return db.prepare('SELECT MAX(attempt) AS attempt FROM task_attempts WHERE '+where).get(...keys(s))?.attempt??null;}
 function listAttempts(s){return db.prepare('SELECT attempt,claimed_at AS claimedAt,state,receipt FROM task_attempts WHERE '+where+' ORDER BY attempt').all(...keys(s));}
 function expectedCommit(s){return db.prepare('SELECT commit_sha FROM task_commits WHERE '+where).get(...keys(s))?.commit_sha??null;}
 function bindCommit(s,sha){if(!/^[a-f0-9]{40}$/.test(sha??''))throw Error('INVALID_COMMIT');return tx(()=>{const task=read(s);if(!task||task.agent!==s.agent)throw Error('INVALID_TASK');const old=expectedCommit(s);if(old!==null){if(old!==sha)throw Error('COMMIT_CONFLICT');return old;}if(task.state!=='pending')throw Error('TASK_ALREADY_STARTED');db.prepare('INSERT INTO task_commits VALUES(?,?,?,?,?)').run(...keys(s),sha);return sha;});}
 function listTaskScopes({tenantId,projectId}){
 if(![tenantId,projectId].every(v=>typeof v==='string'&&v.trim()&&v.length<=256))throw Error('INVALID_SCOPE');
 const rows=db.prepare('SELECT tenant,project,run,key,agent FROM tasks WHERE tenant=? AND project=? ORDER BY run,key LIMIT 1001').all(tenantId,projectId);
 if(rows.length>1000)throw Error('TASK_SCOPE_LIMIT');
 return rows.map(r=>({tenantId:r.tenant,projectId:r.project,runId:r.run,key:r.key,agent:r.agent}));
 }
 return Object.freeze({register,read,claim,record,authorizeRetry,currentAttempt,listAttempts,bindCommit,expectedCommit,listTaskScopes,history:s=>db.prepare('SELECT version,decision FROM task_history WHERE '+where+' ORDER BY version').all(...keys(s)).map(r=>({version:r.version,decision:JSON.parse(r.decision)})),close:()=>db.close()});
}
