export async function readBoundedAgentJson(response,maxBytes=65536){
 if(!Number.isSafeInteger(maxBytes)||maxBytes<1||maxBytes>262144)throw Error('INVALID_EVIDENCE_LIMIT');
 const reader=response.body?.getReader();if(!reader)throw Error('INVALID_EVIDENCE');
 const chunks=[];let size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;if(!(value instanceof Uint8Array))throw Error('INVALID_EVIDENCE');size+=value.byteLength;if(size>maxBytes){await reader.cancel();throw Error('EVIDENCE_TOO_LARGE');}chunks.push(value);}}finally{reader.releaseLock();}
 return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)));
}
