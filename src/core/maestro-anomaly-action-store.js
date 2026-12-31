import {transitionAnomaly} from './maestro-anomaly-lifecycle.js';
import {openPrivateDatabase,transactionRunner} from './maestro-sqlite-policy.js';
import {planAnomalyAction} from './maestro-anomaly-planner.js';
export function openAnomalyActionStore({filename,authorize=()=>false}){
 const db=openPrivateDatabase(filename),tx=transactionRunner(db);
 db.exec('CREATE TABLE IF NOT EXISTS maestro_anomalies(tenant TEXT NOT NULL,project TEXT NOT NULL,id TEXT NOT NULL,payload TEXT NOT NULL,PRIMARY KEY(tenant,project,id)) STRICT');
 db.exec("CREATE TABLE IF NOT EXISTS anomaly_actions(tenant TEXT NOT NULL,project TEXT NOT NULL,anomaly TEXT NOT NULL,version INTEGER NOT NULL,operation TEXT NOT NULL,agent TEXT NOT NULL,state TEXT NOT NULL,created_at TEXT NOT NULL,PRIMARY KEY(tenant,project,anomaly,version,operation)) STRICT");
 function reserve(entry,options){
 const p=planAnomalyAction(entry,options);
 if(p.action!=='plan')return p;
 if(authorize(p)!==true)return {...p,action:'block',reason:'FORBIDDEN'};
 return tx(()=>{
 const row=db.prepare('SELECT payload FROM maestro_anomalies WHERE tenant=? AND project=? AND id=?').get(p.tenantId,p.projectId,p.anomalyId);
 if(!row)return {...p,action:'block',reason:'ANOMALY_NOT_FOUND'};
 const current=planAnomalyAction(JSON.parse(row.payload),options);
 if(current.action!=='plan'||current.idempotencyKey!==p.idempotencyKey||current.agent!==p.agent)return {...p,action:'block',reason:'STALE_ANOMALY'};
 const result=db.prepare("INSERT INTO anomaly_actions VALUES(?,?,?,?,?,?,'reserved',?) ON CONFLICT DO NOTHING").run(p.tenantId,p.projectId,p.anomalyId,p.expectedVersion,p.operation,p.agent,new Date().toISOString());
 return {...p,action:result.changes===1?'reserved':'block',...(result.changes===1?{}:{reason:'ALREADY_RESERVED'})};
 });
 }
 function claim(p){
 if(!p||!['tenantId','projectId','anomalyId','operation','agent'].every(k=>typeof p[k]==='string'&&p[k].trim())||!Number.isSafeInteger(p.expectedVersion)||p.expectedVersion<0)throw Error('INVALID_ANOMALY_PLAN');
 return tx(()=>{
 const row=db.prepare('SELECT payload FROM maestro_anomalies WHERE tenant=? AND project=? AND id=?').get(p.tenantId,p.projectId,p.anomalyId);
 if(!row)return {action:'block',reason:'ANOMALY_NOT_FOUND'};
 const current=planAnomalyAction(JSON.parse(row.payload));
 if(current.action!=='plan'||current.expectedVersion!==p.expectedVersion||current.operation!==p.operation||current.agent!==p.agent)return {action:'block',reason:'STALE_ANOMALY'};
 if(authorize({...current,action:'claim'})!==true)return {action:'block',reason:'FORBIDDEN'};
 const result=db.prepare("UPDATE anomaly_actions SET state='claimed' WHERE tenant=? AND project=? AND anomaly=? AND version=? AND operation=? AND agent=? AND state='reserved'").run(p.tenantId,p.projectId,p.anomalyId,p.expectedVersion,p.operation,p.agent);
 return result.changes===1?{...current,action:'claimed'}:{action:'block',reason:'NOT_RESERVED'};
 });
 }
 function complete(p,decision,{verifyEvidence=()=>false}={}){
 if(!p||decision?.action!=='transition'||decision.id!==p.anomalyId||decision.expectedVersion!==p.expectedVersion||decision.scope?.tenantId!==p.tenantId||decision.scope?.projectId!==p.projectId||decision.command?.role!==p.agent)throw Error('INVALID_EVIDENCE');
 return tx(()=>{
 const row=db.prepare('SELECT payload FROM maestro_anomalies WHERE tenant=? AND project=? AND id=?').get(p.tenantId,p.projectId,p.anomalyId);
 if(!row)throw Error('INVALID_ANOMALY');
 const old=JSON.parse(row.payload),current=planAnomalyAction(old);
 if(current.action!=='plan'||current.expectedVersion!==p.expectedVersion||current.operation!==p.operation||current.agent!==p.agent||current.idempotencyKey!==p.idempotencyKey)throw Error('STALE_ANOMALY');
 const args=[p.tenantId,p.projectId,p.anomalyId,p.expectedVersion,p.operation,p.agent];
 if(!db.prepare("SELECT 1 FROM anomaly_actions WHERE tenant=? AND project=? AND anomaly=? AND version=? AND operation=? AND agent=? AND state='claimed'").get(...args))throw Error('NOT_CLAIMED');
 if(authorize({...current,action:'complete',command:decision.command})!==true)throw Error('FORBIDDEN');
 if(verifyEvidence({claim:current,entry:old,command:decision.command})!==true)throw Error('INVALID_EVIDENCE');
 if((old.lifecycle??[]).some(e=>e.evidence===decision.command.evidence))throw Error('EVIDENCE_REUSED');
 const next={...transitionAnomaly(old,decision.command),version:old.version+1};
 db.prepare('UPDATE maestro_anomalies SET payload=? WHERE tenant=? AND project=? AND id=?').run(JSON.stringify(next),p.tenantId,p.projectId,p.anomalyId);
 db.prepare("UPDATE anomaly_actions SET state='completed' WHERE tenant=? AND project=? AND anomaly=? AND version=? AND operation=? AND agent=?").run(...args);
 return next;
 });
 }
 function list({tenantId,projectId}){
 if(![tenantId,projectId].every(v=>typeof v==='string'&&v.trim()&&v.length<=256))throw Error('INVALID_SCOPE');
 return db.prepare('SELECT anomaly AS anomalyId,version AS expectedVersion,operation,agent,state,created_at AS createdAt FROM anomaly_actions WHERE tenant=? AND project=? ORDER BY anomaly,version,operation').all(tenantId,projectId);
 }
 return Object.freeze({reserve,claim,complete,list,close:()=>db.close()});
}
