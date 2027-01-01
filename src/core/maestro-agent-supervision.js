const names=['architecte','eclaireur','sentinelle','maestro'];
export function buildAgentSupervision({configuredAgents,actions}){
 if(!configuredAgents||typeof configuredAgents!=='object'||!Array.isArray(actions))throw Error('INVALID_SUPERVISION_DATA');
 const seen=new Set();
 const result=names.map(agent=>({agent,configured:Object.hasOwn(configuredAgents,agent),availability:'unknown',reserved:0,claimed:0,completed:0,lastMissionAt:null}));
 for(const a of actions){
 const row=result.find(r=>r.agent===a.agent);
 if(!row||!['reserved','claimed','completed'].includes(a.state)||typeof a.anomalyId!=='string'||!Number.isSafeInteger(a.expectedVersion)||a.expectedVersion<0||typeof a.operation!=='string'||typeof a.createdAt!=='string'||!Number.isFinite(Date.parse(a.createdAt)))throw Error('INVALID_SUPERVISION_ACTION');
 const key=JSON.stringify([a.anomalyId,a.expectedVersion,a.operation]);if(seen.has(key))throw Error('DUPLICATE_SUPERVISION_ACTION');seen.add(key);
 row[a.state]++;
 if(row.lastMissionAt===null||Date.parse(a.createdAt)>Date.parse(row.lastMissionAt))row.lastMissionAt=a.createdAt;
 }
 return Object.freeze(result.map(Object.freeze));
}
