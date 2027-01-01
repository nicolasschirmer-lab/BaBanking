import {validRepository,validToken,githubTimeout,githubHeaders} from './maestro-github-policy.js';
// Credentials supplied by trusted runtime, never persisted.
export function createGithubClient({token,repository,ref,workflows,fetchImpl=fetch,lookupReceipt}){
 if(!validToken(token)||!validRepository(repository)||typeof ref!=='string'||!ref.startsWith('feature/')||!Array.isArray(workflows)||typeof fetchImpl!=='function'||typeof lookupReceipt!=='function')throw Error('INVALID_CLIENT');
 const allowed=new Set(workflows);
 function check(t){if(t?.repository!==repository||t.ref!==ref||!allowed.has(t.workflow)||!/^[-\w.]+\.ya?ml$/.test(t.workflow))throw Error('FORBIDDEN_TARGET');}
 return Object.freeze({
 async dispatch(t){
  check(t);
  if(typeof t.inputs?.maestro_task!=='string'||t.inputs.maestro_task.length>4096)throw Error('INVALID_INPUT');
  const response=await fetchImpl('https://api.github.com/repos/'+repository+'/actions/workflows/'+encodeURIComponent(t.workflow)+'/dispatches',{method:'POST',redirect:'error',headers:{...githubHeaders(token),'Content-Type':'application/json'},body:JSON.stringify({ref,inputs:{maestro_task:t.inputs.maestro_task}}),signal:githubTimeout()});
  if(response.status!==204)throw Error('GITHUB_DISPATCH_FAILED');
 },
 async lookupReceipt(t){check(t);return lookupReceipt(t);}
 });
}
