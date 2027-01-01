export function createAnomalyHttpTransport({baseUrl,token,fetchImpl=globalThis.fetch,timeoutMs=15000}){
 const base=new URL(baseUrl);
 if(base.protocol!=='https:'||base.username||base.password||base.search||base.hash||typeof token!=='string'||!token.trim()||/\s/.test(token)||!Number.isSafeInteger(timeoutMs)||timeoutMs<100||timeoutMs>60000)throw Error('INVALID_TRANSPORT_CONFIG');
 const endpoint=operation=>new URL(base.pathname.replace(/\/$/,'')+'/'+operation,base.origin);
 async function call(operation,claim){
 const response=await fetchImpl(endpoint(operation),{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(claim),redirect:'error',cache:'no-store',signal:AbortSignal.timeout(timeoutMs)});
 if(operation==='lookup'&&response.status===204)return null;
 if(operation==='submit'&&response.status===202)return;
 if(operation!=='lookup'||response.status!==200)throw Error('AGENT_TRANSPORT_FAILED');
 const reader=response.body?.getReader();if(!reader)throw Error('INVALID_EVIDENCE');
 const chunks=[];let size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>65536){await reader.cancel();throw Error('EVIDENCE_TOO_LARGE');}chunks.push(value);}}finally{reader.releaseLock();}
 return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)));
 }
 return Object.freeze({submit:claim=>call('submit',claim),lookup:claim=>call('lookup',claim)});
}
