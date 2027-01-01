// Read-only orphan assessment. Never releases or starts a worker.
export async function assessOrphanPage({states,observer,authorize,after='0',limit=100}) {
 if(states?.mode!=='postgres'||typeof states.orphans!=='function'||typeof observer?.observe!=='function'||typeof observer?.verify!=='function'||typeof authorize!=='function')throw new TypeError('Missing orphan assessment boundary');
 if(!Number.isInteger(limit)||limit<1||limit>500)throw new TypeError('Invalid page size');
 const records=await states.orphans(after,limit);
 if(!Array.isArray(records)||records.length>limit)throw new Error('Invalid orphan inventory');
 const results=[];
 for(const record of records){
  try {
   if(await authorize(record)!==true){results.push({token:record.token,status:'authorization-denied'});continue;}
   const evidence=await observer.observe(record);
   const matches=evidence&&['token','workId','agentId','environmentId'].every(k=>typeof record[k]==='string'&&record[k].length>0&&evidence[k]===record[k]);
   if(!matches||await observer.verify(evidence,record)!==true){results.push({token:record.token,status:'hold',reason:'unverified-observation'});continue;}
   const reason=evidence.state==='RUNNING'?'agent-active':evidence.state==='STOPPED'?'manual-identity-reconciliation-required':'unknown-agent-state';
   results.push({token:record.token,status:'hold',reason});
  }catch{results.push({token:record.token,status:'hold',reason:'assessment-failed'});}
 }
 return {results,nextCursor:records.length?records[records.length-1].token:after,hasMore:records.length===limit};
}
