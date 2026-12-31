// Local trusted host only. No external dispatch or authorization.
import {DatabaseSync} from 'node:sqlite';
import {isAbsolute,dirname} from 'node:path';
import {lstatSync,openSync,closeSync,existsSync} from 'node:fs';
const valid=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(x);
const scope=s=>{if(![s?.tenantId,s?.projectId,s?.runId].every(valid))throw Error('INVALID_SCOPE');return [s.tenantId,s.projectId,s.runId];};
export function openFallbackStore(filename){
 if(typeof filename!=='string'||!isAbsolute(filename))throw Error('PRIVATE_PATH_REQUIRED');
 const parent=lstatSync(dirname(filename));
 if(!parent.isDirectory()||parent.isSymbolicLink()||(parent.mode&0o077)!==0)throw Error('PRIVATE_DIRECTORY_REQUIRED');
 const fresh=!existsSync(filename);
 if(fresh)closeSync(openSync(filename,'wx',0o600));
 const file=lstatSync(filename);
 if(!file.isFile()||file.isSymbolicLink()||(file.mode&0o077)!==0)throw Error('PRIVATE_FILE_REQUIRED');
 const db=new DatabaseSync(filename);
 try{
 db.exec('PRAGMA busy_timeout=5000; PRAGMA trusted_schema=OFF; PRAGMA synchronous=FULL;');
 if(fresh)db.exec("BEGIN IMMEDIATE; PRAGMA application_id=1296123190; PRAGMA user_version=1; CREATE TABLE reservations(tenant TEXT NOT NULL,project TEXT NOT NULL,run TEXT NOT NULL,id TEXT NOT NULL,status TEXT NOT NULL CHECK(status IN ('reserved','completed','failed')),evidence TEXT NOT NULL,PRIMARY KEY(tenant,project,run,id)) STRICT; COMMIT;");
 if(db.prepare('PRAGMA application_id').get().application_id!==1296123190||db.prepare('PRAGMA user_version').get().user_version!==1)throw Error('UNKNOWN_DATABASE');
 const insert=db.prepare("INSERT INTO reservations SELECT ?,?,?,?,'reserved',? WHERE NOT EXISTS (SELECT 1 FROM reservations WHERE tenant=? AND project=? AND run=? AND status='reserved') AND (SELECT COUNT(*) FROM reservations WHERE tenant=? AND project=? AND run=?) < ? ON CONFLICT DO NOTHING");
 const finish=db.prepare("UPDATE reservations SET status=?,evidence=? WHERE tenant=? AND project=? AND run=? AND id=? AND status='reserved'");
 const list=db.prepare('SELECT id,status,evidence FROM reservations WHERE tenant=? AND project=? AND run=? ORDER BY id');
 const check=(id,evidence)=>{if(!valid(id)||typeof evidence!=='string'||!evidence.trim()||evidence.length>4096)throw Error('INVALID_RECORD');};
 return Object.freeze({
 reserve(s,id,evidence,maxAttempts=5){check(id,evidence);if(!Number.isSafeInteger(maxAttempts)||maxAttempts<1)throw Error('INVALID_BUDGET');return insert.run(...scope(s),id,evidence,...scope(s),...scope(s),maxAttempts).changes===1;},
 finalize(s,id,status,evidence){check(id,evidence);if(!['completed','failed'].includes(status))throw Error('INVALID_STATUS');return finish.run(status,evidence,...scope(s),id).changes===1;},
 list(s){return list.all(...scope(s)).map(r=>({...r,tenantId:s.tenantId,projectId:s.projectId,runId:s.runId}));},
 close(){db.close();}
 });
 }catch(e){db.close();throw e;}
}
