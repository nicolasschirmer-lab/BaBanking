const agents=new Set(['architecte','eclaireur','sentinelle','maestro']);
export function instrumentAgentTransport({agent,transport,onEvent,onFailure=()=>{},clock=()=>performance.now(),now=()=>new Date().toISOString()}){
 if(!agents.has(agent)||typeof transport?.submit!=='function'||typeof transport?.lookup!=='function'||typeof onEvent!=='function')throw Error('INVALID_TELEMETRY_CONFIG');
 let collectionFailures=0;
 const failed=()=>{collectionFailures=Math.min(Number.MAX_SAFE_INTEGER,collectionFailures+1);try{onFailure();}catch{/* preserve mission */}};
 async function call(operation,claim){
 let start;try{start=clock();}catch{start=NaN;}let outcome='error';
 try{const result=await transport[operation](claim);outcome=operation==='lookup'&&result==null?'pending':'success';return result;}
 finally{try{const durationMs=clock()-start;const at=now();if(Number.isFinite(durationMs)&&durationMs>=0&&Number.isFinite(Date.parse(at)))await onEvent(Object.freeze({agent,operation,outcome,durationMs,at}));else failed();}catch{failed();/* telemetry must not trigger mission replay */}}
 }
 return Object.freeze({submit:claim=>call('submit',claim),lookup:claim=>call('lookup',claim),telemetryHealth:()=>({available:collectionFailures===0,collectionFailures})});
}
export function summarizeAgentTelemetry(events){
 if(!Array.isArray(events)||events.length>10000)throw Error('INVALID_TELEMETRY');
 return [...agents].map(agent=>{
 const rows=events.filter(e=>e.agent===agent);
 if(rows.some(e=>!['submit','lookup'].includes(e.operation)||!['success','pending','error'].includes(e.outcome)||!Number.isFinite(e.durationMs)||e.durationMs<0||!Number.isFinite(Date.parse(e.at))))throw Error('INVALID_TELEMETRY');
 const errors=rows.filter(e=>e.outcome==='error').length;
 return {agent,communications:rows.length,errors,communicationSuccessRate:rows.length?(rows.length-errors)/rows.length:null,meanResponseMs:rows.length?rows.reduce((s,e)=>s+e.durationMs,0)/rows.length:null,lastCommunicationAt:rows.reduce((last,e)=>last===null||Date.parse(e.at)>Date.parse(last)?e.at:last,null)};
 });
}
