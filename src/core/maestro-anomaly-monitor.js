export function createAnomalyMonitor({anomalies,coordinator,listScopes,authorize=()=>false,maxActions=50}){
 if(!Number.isSafeInteger(maxActions)||maxActions<1||maxActions>1000||typeof listScopes!=='function')throw Error('INVALID_MONITOR');
 let running=false;
 async function tick(){
 if(running)return {action:'skip',reason:'MONITOR_BUSY'};
 running=true;
 const results=[],seen=new Set();
 try{
 const scopes=await listScopes();
 if(!Array.isArray(scopes)||scopes.length>1000)throw Error('INVALID_SCOPES');
 for(const scope of scopes){
 if(!scope||!['tenantId','projectId'].every(k=>typeof scope[k]==='string'&&scope[k].trim()&&scope[k].length<=256))continue;
 const s=Object.freeze({tenantId:scope.tenantId,projectId:scope.projectId});
 const key=JSON.stringify([s.tenantId,s.projectId]);
 if(seen.has(key)||authorize({...s,action:'monitor'})!==true)continue;
 seen.add(key);
 for(const entry of anomalies.list(s)){
 if(results.length>=maxActions)return {action:'completed',limited:true,results};
 if(entry.tenantId!==s.tenantId||entry.projectId!==s.projectId||entry.status==='closed')continue;
 try{const result=await coordinator.advance(s,entry.id);results.push({...s,anomalyId:entry.id,result});}
 catch{results.push({...s,anomalyId:entry.id,result:{action:'block',reason:'MONITOR_ACTION_FAILED'}});}
 }
 }
 return {action:'completed',limited:false,results};
 }finally{running=false;}
 }
 return Object.freeze({tick});
}
