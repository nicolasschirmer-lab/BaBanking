export const validRepository=value=>typeof value==='string'&&/^[\w.-]+\/[\w.-]+$/.test(value)&&value.split('/').every(x=>x!=='.'&&x!=='..');
export const validToken=value=>typeof value==='string'&&!!value.trim()&&!/[\r\n]/.test(value);
export const githubTimeout=()=>AbortSignal.timeout(15000);
export const githubHeaders=token=>({Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'});
