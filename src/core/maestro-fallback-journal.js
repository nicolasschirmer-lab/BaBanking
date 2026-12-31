import {DatabaseSync} from 'node:sqlite';
import {isAbsolute,dirname} from 'node:path';
import {lstatSync,openSync,closeSync,existsSync} from 'node:fs';
const valid=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(x);
const keys=s=>{if(![s?.tenantId,s?.projectId,s?.runId].every(valid))throw Error('INVALID_SCOPE');return [s.tenantId,s.projectId,s.runId];};
const statuses=['completed','failed','reconciliation-required','nothing-pending','no-accessible-work','budget-exhausted','execution-unavailable'];
export function openFallbackJournal(filename){
 if(typeof filename!=='string'||!isAbsolute(filename))throw Error('PRIVATE_PATH_REQUIRED');
 const parent=lstatSync(dirname(filename));if(!parent.isDirectory()||parent.isSymbolicLink()||(parent.mode&63)!==0)throw Error('PRIVATE_DIRECTORY_REQUIRED');
 const fresh=!existsSync(filename);if(fresh)closeSync(openSync(filename,'wx',0o600));
 const file=lstatSync(filename);if(!file.isFile()||file.isSymbolicLink()||(file.mode&63)!==0)throw Error('PRIVATE_FILE_REQUIRED');
 const db=new DatabaseSync(filename);
 try{
 db.exec('PRAGMA busy_timeout=5000; PRAGMA trusted_schema=OFF; PRAGMA synchronous=FULL;');
 if(fresh)db.exec("BEGIN IMMEDIATE; PRAGMA application_id=1296123191; PRAGMA user_version=1; CREATE TABLE events(seq INTEGER PRIMARY KEY,tenant TEXT NOT NULL,project TEXT NOT NULL,run TEXT NOT NULL,action TEXT NOT NULL,status TEXT NOT NULL,at INTEGER NOT NULL) STRICT; CREATE INDEX events_scope ON events(tenant,project,run,seq); COMMIT;");
 if(db.prepare('PRAGMA application_id').get().application_id!==1296123191||db.prepare('PRAGMA user_version').get().user_version!==1)throw Error('UNKNOWN_DATABASE');
 const insert=db.prepare('INSERT INTO events(tenant,project,run,action,status,at) VALUES(?,?,?,?,?,?)');
 const latest=db.prepare('SELECT seq,action,status,at FROM events WHERE tenant=? AND project=? AND run=? ORDER BY seq DESC LIMIT ?');
 return Object.freeze({append({scope,action,status,now}){if(!['plan','continue'].includes(action)||!statuses.includes(status)||!Number.isSafeInteger(now)||now<0)throw Error('INVALID_EVENT');insert.run(...keys(scope),action,status,now);},history(scope,limit=100){if(!Number.isSafeInteger(limit)||limit<1||limit>1000)throw Error('INVALID_LIMIT');return latest.all(...keys(scope),limit);},close(){db.close();}});
 }catch(e){db.close();throw e;}
}
