// Decoder must enforce output limit during decompression and reject duplicate entries.
export function createGithubArchiveReader({token,repository,fetchImpl=fetch,decodeZip}){
 if(typeof token!=='string'||!token.trim()||/[\r\n]/.test(token)||!/^[-\w.]+\/[-\w.]+$/.test(repository)||repository.split('/').some(x=>x==='.'||x==='..')||typeof decodeZip!=='function')throw Error('INVALID_ARCHIVE_READER');
 return async function readArchive(s){
  if(s?.repository!==repository||!Number.isSafeInteger(s.artifactId)||s.artifactId<1||s.filename!=='maestro-receipt.json'||!Number.isInteger(s.maxBytes)||s.maxBytes<1||s.maxBytes>1048576)throw Error('INVALID_ARCHIVE_TARGET');
  const signal=AbortSignal.timeout(15000);
  const r=await fetchImpl('https://api.github.com/repos/'+repository+'/actions/artifacts/'+s.artifactId+'/zip',{headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json'},redirect:'manual',signal});
  if(r.status!==302)throw Error('INVALID_ARCHIVE_REDIRECT');
  const u=new URL(r.headers.get('location'));
  if(u.protocol!=='https:'||u.username||u.password||u.port||!(u.hostname.endsWith('.blob.core.windows.net')||u.hostname.endsWith('.actions.githubusercontent.com')))throw Error('UNTRUSTED_ARCHIVE_HOST');
  const a=await fetchImpl(u.href,{redirect:'error',signal});
  if(a.status!==200||!a.body)throw Error('ARCHIVE_DOWNLOAD_FAILED');
  const reader=a.body.getReader(),chunks=[];let total=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>s.maxBytes)throw Error('ARCHIVE_TOO_LARGE');chunks.push(Buffer.from(value));}}finally{await reader.cancel();}
  const decoded=await decodeZip(Buffer.concat(chunks),{filename:s.filename,maxOutputBytes:65536});
  if(typeof decoded!=='string'||Buffer.byteLength(decoded)>65536)throw Error('INVALID_RECEIPT_SIZE');
  const receipt=JSON.parse(decoded);
  if(!receipt||typeof receipt!=='object'||Array.isArray(receipt))throw Error('INVALID_RECEIPT');
  return receipt;
 };
}
