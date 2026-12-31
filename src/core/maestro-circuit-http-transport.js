import {readBoundedAgentJson} from './maestro-bounded-agent-json.js';
export function createCircuitHttpTransport({url,token,fetchImpl=globalThis.fetch,timeoutMs=15000}){
 const endpoint=new URL(url);
 if(endpoint.protocol!=='https:'||endpoint.username||endpoint.password||endpoint.search||endpoint.hash||typeof token!=='string'||!token||/\s/.test(token)||typeof fetchImpl!=='function'||!Number.isSafeInteger(timeoutMs)||timeoutMs<100||timeoutMs>60000)throw Error('INVALID_TRANSPORT_CONFIG');
 return Object.freeze({async execute(task){
 const body=JSON.stringify(task);
 if(typeof body!=='string'||Buffer.byteLength(body)>65536)throw Error('TASK_TOO_LARGE');
 const response=await fetchImpl(endpoint.href,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',Accept:'application/json'},body,redirect:'error',cache:'no-store',signal:AbortSignal.timeout(timeoutMs)});
 if(response.status!==200)throw Error('AGENT_TRANSPORT_FAILED');
 if(response.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')throw Error('INVALID_EVIDENCE');
 return readBoundedAgentJson(response,262144);
 }});
}
