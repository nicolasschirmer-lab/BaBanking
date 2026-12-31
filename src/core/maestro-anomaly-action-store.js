import {openPrivateDatabase,transactionRunner} from './maestro-sqlite-policy.js';
import {planAnomalyAction} from './maestro-anomaly-planner.js';
export function openAnomalyActionStore({filename,authorize=()=>false}){
 const db=openPrivateDatabase(filename),tx=transactionRunner(db);
 db.exec("CREATE TABLE IF NOT EXISTS anomaly_actions(tenant TEXT NOT NULL,project TEXT NOT NULL,anomaly TEXT NOT NULL,version INTEGER NOT NULL,operation TEXT NOT NULL,agent TEXT NOT NULL,state TEXT NOT NULL,created_at TEXT NOT NULL,PRIMARY KEY(tenant,project,anomaly,version,operation)) STRICT");
 function reserve(entry,options){
 const p=planAnomalyAction(entry,options);
 if(p.action!=='plan')return p;
 if(authorize(p)!==true)return {...p,action:'block',reason:'FORBIDDEN'};
 return tx(()=>{
 const result=db.prepare("INSERT INTO anomaly_actions VALUES(?,?,?,?,?,?,'reserved',?) ON CONFLICT DO NOTHING").run(p.tenantId,p.projectId,p.anomalyId,p.expectedVersion,p.operation,p.agent,new Date().toISOString());
 return {...p,action:result.changes===1?'reserved':'block',...(result.changes===1?{}:{reason:'ALREADY_RESERVED'})};
 });
 }
 function list({tenantId,projectId}){
 if(![tenantId,projectId].every(v=>typeof v==='string'&&v.trim()&&v.length<=256))throw Error('INVALID_SCOPE');
 return db.prepare('SELECT anomaly AS anomalyId,version AS expectedVersion,operation,agent,state,created_at AS createdAt FROM anomaly_actions WHERE tenant=? AND project=? ORDER BY anomaly,version,operation').all(tenantId,projectId);
 }
 return Object.freeze({reserve,list,close:()=>db.close()});
}
