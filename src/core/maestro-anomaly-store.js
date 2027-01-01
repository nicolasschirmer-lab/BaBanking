import {openPrivateDatabase,transactionRunner} from './maestro-sqlite-policy.js';
import {recordAnomaly} from './maestro-anomaly-registry.js';
import {transitionAnomaly} from './maestro-anomaly-lifecycle.js';
import {isAbsolute} from 'node:path';
export function openAnomalyStore({filename,authorizeTransition=()=>false,verifyEvidence=()=>false}){
 if(typeof filename!=='string'||!isAbsolute(filename))throw Error('INVALID_PATH');
 const db=openPrivateDatabase(filename);
 db.exec('CREATE TABLE IF NOT EXISTS maestro_anomalies(tenant TEXT NOT NULL,project TEXT NOT NULL,id TEXT NOT NULL,payload TEXT NOT NULL,PRIMARY KEY(tenant,project,id)) STRICT');
 const tx=transactionRunner(db);
 function list({tenantId,projectId}){
 if(![tenantId,projectId].every(v=>typeof v==='string'&&v.trim()&&v.length<=256))throw Error('INVALID_SCOPE');
 return db.prepare('SELECT payload FROM maestro_anomalies WHERE tenant=? AND project=? ORDER BY id').all(tenantId,projectId).map(r=>JSON.parse(r.payload));
 }
 function record(diagnostic,at){
 return tx(()=>{
 const entries=list(diagnostic),next=recordAnomaly(entries,diagnostic,at);
 const candidate=next.find(x=>!entries.includes(x));
 const previous=entries.find(x=>x.id===candidate.id);
 const changed={...candidate,version:(previous?.version??-1)+1};
 db.prepare('INSERT INTO maestro_anomalies VALUES(?,?,?,?) ON CONFLICT(tenant,project,id) DO UPDATE SET payload=excluded.payload').run(changed.tenantId,changed.projectId,changed.id,JSON.stringify(changed));
 return changed;
 });
 }
 function transition(scope,id,expectedVersion,command){
 return tx(()=>{
 const old=list(scope).find(x=>x.id===id);
 if(!old)throw Error('INVALID_ANOMALY');
 if(!Number.isSafeInteger(expectedVersion)||expectedVersion!==(old.version??0))throw Error('STALE_ANOMALY');
 if(authorizeTransition({scope:{tenantId:old.tenantId,projectId:old.projectId},id,command})!==true)throw Error('FORBIDDEN');
 if(verifyEvidence({entry:old,command})!==true)throw Error('INVALID_EVIDENCE');
 const next={...transitionAnomaly(old,command),version:expectedVersion+1};
 db.prepare('UPDATE maestro_anomalies SET payload=? WHERE tenant=? AND project=? AND id=?').run(JSON.stringify(next),old.tenantId,old.projectId,id);
 return next;
 });
 }
 return Object.freeze({list,record,transition,close:()=>db.close()});
}
