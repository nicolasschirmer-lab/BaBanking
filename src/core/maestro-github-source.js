// Archive reader is injected; it must safely extract only maestro-receipt.json.
export function createGithubSource({token,repository,fetchImpl=fetch,readArchive}){
 if(typeof token!=='string'||!token.trim()||/[\r\n]/.test(token)||typeof repository!=='string'||!repository.match(/^[\w.-]+\/[\w.-]+$/)||repository.split('/').some(x=>x==='.'||x==='..')||typeof readArchive!=='function')throw Error('INVALID_SOURCE');
 const base='https://api.github.com/repos/'+repository;
 async function get(path){
  const r=await fetchImpl(base+path,{headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},redirect:'error',signal:AbortSignal.timeout(15000)});
  if(r.status!==200)throw Error('GITHUB_READ_FAILED');
  return r.json();
 }
 return Object.freeze({
 async listRuns(e){
  if(e?.repository!==repository||!/^\.github\/workflows\/[-\w.]+\.ya?ml$/.test(e.workflowPath)||!e.ref?.startsWith('feature/')||!/^[a-f0-9]{40}$/.test(e.commit))throw Error('INVALID_TARGET');
  const q=new URLSearchParams({branch:e.ref,head_sha:e.commit,event:'workflow_dispatch',per_page:'100'});
  const data=await get('/actions/workflows/'+encodeURIComponent(e.workflowPath.split('/').pop())+'/runs?'+q);
  if(!Array.isArray(data.workflow_runs)||!Number.isSafeInteger(data.total_count))throw Error('INVALID_RUN_LIST');
  return {runs:data.workflow_runs,complete:data.total_count===data.workflow_runs.length};
 },
 async readReceipt(s){
  if(s?.repository!==repository||!Number.isSafeInteger(s.runId)||s.runId<=0)throw Error('INVALID_RUN');
  const data=await get('/actions/runs/'+s.runId+'/artifacts?per_page=100');
  if(!Array.isArray(data.artifacts)||data.total_count!==data.artifacts.length)throw Error('INCOMPLETE_ARTIFACT_LIST');
  const matches=data.artifacts.filter(a=>a.name==='maestro-receipt');
  if(!matches.length)return null;
  if(matches.length!==1)throw Error('AMBIGUOUS_ARTIFACT');
  const a=matches[0];
  if(a.expired!==false||!Number.isSafeInteger(a.id)||a.id<=0||!Number.isSafeInteger(a.size_in_bytes)||a.size_in_bytes<1||a.size_in_bytes>1048576||a.workflow_run?.id!==s.runId)throw Error('INVALID_ARTIFACT');
  return readArchive({repository,runId:s.runId,artifactId:a.id,maxBytes:1048576,filename:'maestro-receipt.json'});
 }
 });
}
