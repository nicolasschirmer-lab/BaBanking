import {openPrivateDatabase,transactionRunner} from './maestro-sqlite-policy.js';
const agents=['architecte','eclaireur','sentinelle','maestro'];
export function openAgentTelemetryStore({filename,authorize=()=>false,maxEvents=10000}){
 if(!Number.isSafeInteger(maxEvents)||maxEvents<1||maxEvents>10000)throw Error('INVALID_RETENTION');
 const db=openPrivateDatabase(filename),tx=transactionRunner(db);
 db.exec('CREATE TABLE IF NOT EXISTS maestro_agent_telemetry(id INTEGER PRIMARY KEY,tenant TEXT NOT NULL,project TEXT NOT NULL,agent TEXT NOT NULL,operation TEXT NOT NULL,outcome TEXT NOT NULL,duration REAL NOT NULL,at TEXT NOT NULL) STRICT; CREATE INDEX IF NOT EXISTS maestro_agent_telemetry_scope ON maestro_agent_telemetry(tenant,project,id)');
 function guard(scope,action){if(!scope||!['tenantId','projectId'].every(k=>typeof scope[k]==='string'&&scope[k].trim()&&scope[k].length<=256))throw Error('INVALID_SCOPE');if(authorize({tenantId:scope.tenantId,projectId:scope.projectId,action})!==true)throw Error('FORBIDDEN');}
 function record(scope,event){
 guard(scope,'telemetry:record');
 if(!event||!agents.includes(event.agent)||!['submit','lookup'].includes(event.operation)||!['success','pending','error'].includes(event.outcome)||!Number.isFinite(event.durationMs)||event.durationMs<0||typeof event.at!=='string'||!Number.isFinite(Date.parse(event.at)))throw Error('INVALID_TELEMETRY');
 return tx(()=>{db.prepare('INSERT INTO maestro_agent_telemetry(tenant,project,agent,operation,outcome,duration,at) VALUES(?,?,?,?,?,?,?)').run(scope.tenantId,scope.projectId,event.agent,event.operation,event.outcome,event.durationMs,new Date(event.at).toISOString());db.prepare('DELETE FROM maestro_agent_telemetry WHERE tenant=? AND project=? AND id NOT IN (SELECT id FROM maestro_agent_telemetry WHERE tenant=? AND project=? ORDER BY id DESC LIMIT ?)').run(scope.tenantId,scope.projectId,scope.tenantId,scope.projectId,maxEvents);});
 }
 function list(scope){guard(scope,'telemetry:read');return db.prepare('SELECT agent,operation,outcome,duration AS durationMs,at FROM maestro_agent_telemetry WHERE tenant=? AND project=? ORDER BY id DESC LIMIT ?').all(scope.tenantId,scope.projectId,maxEvents);}
 return Object.freeze({record,list,close:()=>db.close()});
}
