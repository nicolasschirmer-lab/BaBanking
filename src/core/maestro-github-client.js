// Credentials supplied by trusted runtime, never persisted.
export function createGithubClient({token,repository,ref,workflows,fetchImpl=fetch,lookupReceipt}){
 if(typeof token!=='string'||!token.trim()||/[\r\n]/.test(token)||typeof repository!=='string'||!repository.split('/').every(x=>/^[\w.-]+$/.test(x)&&x!=='.'&&x!=='..')||repository.split('/').length!==2||typeof ref!=='string'||!ref.startsWith('feature/')||!Array.isArray(workflows)||typeof fetchImpl!=='function'||typeof lookupReceipt!=='function')throw Error('INVALID_CLIENT');
 const allowed=new Set(workflows);
 function check(t){if(t?.repository!==repository||t.ref!==ref||!allowed.has(t.workflow)||!/^[-\w.]+\.ya?ml$/.test(t.workflow))throw Error('FORBIDDEN_TARGET');}
 return Object.freeze({
 async dispatch(t){
  check(t);
  if(typeof t.inputs?.maestro_task!=='string'||t.inputs.maestro_task.length>4096)throw Error('INVALID_INPUT');
  const response=await fetchImpl('https://api.github.com/repos/'+repository+'/actions/workflows/'+encodeURIComponent(t.workflow)+'/dispatches',{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','Content-Type':'application/json'},body:JSON.stringify({ref,inputs:{maestro_task:t.inputs.maestro_task}}),signal:AbortSignal.timeout(15000)});
  if(response.status!==204)throw Error('GITHUB_DISPATCH_FAILED');
 },
 async lookupReceipt(t){check(t);return lookupReceipt(t);}
 });
}
