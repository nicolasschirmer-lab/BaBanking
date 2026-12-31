import {DatabaseSync} from 'node:sqlite';
import {isAbsolute,dirname} from 'node:path';
import {lstatSync,openSync,closeSync,existsSync} from 'node:fs';
import {nextFallbackRetry} from './maestro-fallback-retry-policy.js';
const key=s=>{const a=[s?.tenantId,s?.projectId,s?.runId];if(!a.every(v=>typeof v==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(v)))throw Error('INVALID_SCOPE');return JSON.stringify(a);};
export function openFallbackRetryStore(filename){
 if(typeof filename!=='string'||!isAbsolute(filename))throw Error('PRIVATE_PATH_REQUIRED');
 const parent=lstatSync(dirname(filename));if(!parent.isDirectory()||parent.isSymbolicLink()||(parent.mode&63)!==0)throw Error('PRIVATE_DIRECTORY_REQUIRED');
 if(!existsSync(filename))closeSync(openSync(filename,'wx',0o600));
 const file=lstatSync(filename);if(!file.isFile()||file.isSymbolicLink()||(file.mode&63)!==0)throw Error('PRIVATE_FILE_REQUIRED');
 const db=new DatabaseSync(filename);
 try{
 db.exec('PRAGMA busy_timeout=5000; PRAGMA synchronous=FULL; PRAGMA trusted_schema=OFF; BEGIN IMMEDIATE;');
 const id=db.prepare('PRAGMA application_id').get().application_id;
 if(id===0){if(db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE name NOT LIKE 'sqlite_%'").get().n!==0)throw Error('UNKNOWN_DATABASE');db.exec("PRAGMA application_id=1296123191; PRAGMA user_version=1; CREATE TABLE retry(scope TEXT PRIMARY KEY,failures INTEGER NOT NULL,retryAt INTEGER,suspended INTEGER NOT NULL,lastAt INTEGER NOT NULL) STRICT; CREATE TABLE journal(seq INTEGER PRIMARY KEY,scope TEXT NOT NULL,action TEXT NOT NULL,status TEXT NOT NULL,at INTEGER NOT NULL) STRICT;");}
 if(db.prepare('PRAGMA application_id').get().application_id!==1296123191||db.prepare('PRAGMA user_version').get().user_version!==1)throw Error('UNKNOWN_DATABASE');
 db.exec('COMMIT');
 const get=db.prepare('SELECT failures,retryAt,suspended,lastAt FROM retry WHERE scope=?');
 const put=db.prepare('INSERT INTO retry VALUES(?,?,?,?,?) ON CONFLICT(scope) DO UPDATE SET failures=excluded.failures,retryAt=excluded.retryAt,suspended=excluded.suspended,lastAt=excluded.lastAt');
 const append=db.prepare('INSERT INTO journal(scope,action,status,at) VALUES(?,?,?,?)');
 return Object.freeze({read(scope){const r=get.get(key(scope));return r?{...r,suspended:!!r.suspended}:null;},record({scope,action,status,now}){if(!['plan','continue'].includes(action))throw Error('INVALID_ACTION');const k=key(scope);db.exec('BEGIN IMMEDIATE');try{const old=get.get(k);if(old&&now<old.lastAt)throw Error('STALE_EVENT');const r=nextFallbackRetry({status,previousFailures:old?.failures??0,now});put.run(k,r.failures,r.retryAt,r.suspended?1:0,now);append.run(k,action,status,now);db.exec('COMMIT');return r;}catch(e){db.exec('ROLLBACK');throw e;}},close(){db.close();}});
 }catch(e){db.close();throw e;}
}
