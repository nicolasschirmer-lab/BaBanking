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
 db.exec('CREATE TABLE IF NOT EXISTS event_receipts(scope TEXT NOT NULL,eventId TEXT NOT NULL,action TEXT NOT NULL,status TEXT NOT NULL,at INTEGER NOT NULL,result TEXT NOT NULL,PRIMARY KEY(scope,eventId)) STRICT; CREATE TABLE IF NOT EXISTS cycle_claim(id INTEGER PRIMARY KEY CHECK(id=1),owner TEXT NOT NULL) STRICT; CREATE TABLE IF NOT EXISTS cycle_recovery(owner TEXT PRIMARY KEY, evidence TEXT NOT NULL, actor TEXT NOT NULL, at INTEGER NOT NULL) STRICT; CREATE TABLE IF NOT EXISTS scan_cursor(id INTEGER PRIMARY KEY CHECK(id=1),position INTEGER NOT NULL CHECK(position>=0)) STRICT; CREATE TABLE IF NOT EXISTS scan_anchor(id INTEGER PRIMARY KEY CHECK(id=1),scope TEXT NOT NULL) STRICT; COMMIT;');
 const get=db.prepare('SELECT failures,retryAt,suspended,lastAt FROM retry WHERE scope=?');
 const put=db.prepare('INSERT INTO retry VALUES(?,?,?,?,?) ON CONFLICT(scope) DO UPDATE SET failures=excluded.failures,retryAt=excluded.retryAt,suspended=excluded.suspended,lastAt=excluded.lastAt');
 const receipt=db.prepare('SELECT action,status,at,result FROM event_receipts WHERE scope=? AND eventId=?');
 const saveReceipt=db.prepare('INSERT INTO event_receipts VALUES(?,?,?,?,?,?)');
 const append=db.prepare('INSERT INTO journal(scope,action,status,at) VALUES(?,?,?,?)');
 const claim=db.prepare('INSERT INTO cycle_claim(id,owner) VALUES(1,?) ON CONFLICT(id) DO NOTHING');
 const inspectClaim=db.prepare('SELECT owner FROM cycle_claim WHERE id=1');
 const release=db.prepare('DELETE FROM cycle_claim WHERE id=1 AND owner=?');
 const validOwner=v=>{if(typeof v!=='string'||!/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(v))throw Error('INVALID_OWNER');return v;};
 const auditRecovery=db.prepare('INSERT INTO cycle_recovery(owner,evidence,actor,at) VALUES(?,?,?,?)');
 const readCursor=db.prepare('SELECT position FROM scan_cursor WHERE id=1');
 const writeCursor=db.prepare('INSERT INTO scan_cursor VALUES(1,?) ON CONFLICT(id) DO UPDATE SET position=excluded.position');
 const readAnchor=db.prepare('SELECT scope FROM scan_anchor WHERE id=1');
 const writeAnchor=db.prepare('INSERT INTO scan_anchor VALUES(1,?) ON CONFLICT(id) DO UPDATE SET scope=excluded.scope');
 return Object.freeze({readAnchor(){return readAnchor.get()?.scope??null;},writeAnchor(scope){writeAnchor.run(key(scope));},readCursor(){return readCursor.get()?.position??0;},writeCursor(position){if(!Number.isSafeInteger(position)||position<0)throw Error('INVALID_CURSOR');writeCursor.run(position);},recoverCycle({owner,evidence,actor,now}){validOwner(owner);validOwner(actor);if(typeof evidence!=='string'||!/^[a-f0-9]{64}$/.test(evidence)||!Number.isSafeInteger(now)||now<0)throw Error('INVALID_RECOVERY_EVIDENCE');db.exec('BEGIN IMMEDIATE');try{if(release.run(owner).changes!==1){db.exec('COMMIT');return false;}auditRecovery.run(owner,evidence,actor,now);db.exec('COMMIT');return true;}catch(e){db.exec('ROLLBACK');throw e;}},inspectCycle(){const row=inspectClaim.get();return row?{owner:row.owner}:null;},claimCycle(owner){return claim.run(validOwner(owner)).changes===1;},releaseCycle(owner){return release.run(validOwner(owner)).changes===1;},read(scope){const r=get.get(key(scope));return r?{...r,suspended:!!r.suspended}:null;},record({scope,action,status,now,eventId}){if(eventId!==undefined&&(typeof eventId!=='string'||!/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/.test(eventId)))throw Error('INVALID_EVENT');if(!['plan','continue'].includes(action))throw Error('INVALID_ACTION');const k=key(scope);db.exec('BEGIN IMMEDIATE');try{if(eventId!==undefined){const existing=receipt.get(k,eventId);if(existing){if(existing.action!==action||existing.status!==status||existing.at!==now)throw Error('EVENT_CONFLICT');db.exec('COMMIT');return JSON.parse(existing.result);}}const old=get.get(k);if(old&&now<old.lastAt)throw Error('STALE_EVENT');const r=nextFallbackRetry({status,previousFailures:old?.failures??0,now});put.run(k,r.failures,r.retryAt,r.suspended?1:0,now);append.run(k,action,status,now);if(eventId!==undefined)saveReceipt.run(k,eventId,action,status,now,JSON.stringify(r));db.exec('COMMIT');return r;}catch(e){db.exec('ROLLBACK');throw e;}},close(){db.close();}});
 }catch(e){db.close();throw e;}
}
