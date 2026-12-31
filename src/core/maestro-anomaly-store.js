import {openPrivateDatabase,transactionRunner} from './maestro-sqlite-policy.js';
import {recordAnomaly} from './maestro-anomaly-registry.js';
import {isAbsolute} from 'node:path';
export function openAnomalyStore({filename}){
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
 const changed=next.find(x=>!entries.includes(x));
 db.prepare('INSERT INTO maestro_anomalies VALUES(?,?,?,?) ON CONFLICT(tenant,project,id) DO UPDATE SET payload=excluded.payload').run(changed.tenantId,changed.projectId,changed.id,JSON.stringify(changed));
 return changed;
 });
 }
 return Object.freeze({list,record,close:()=>db.close()});
}
