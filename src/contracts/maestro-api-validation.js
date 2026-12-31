// Never include credential values in validation errors.
export function isLoginResponse(value){
 return value!==null&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===2&&Object.hasOwn(value,'token')&&Object.hasOwn(value,'expiresAt')&&typeof value.token==='string'&&/^[a-f0-9]{64}$/.test(value.token)&&Number.isSafeInteger(value.expiresAt)&&value.expiresAt>0;
}
export function isLogoutResponse(value){
 return value!==null&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===1&&Object.hasOwn(value,'ok')&&value.ok===true;
}

const nonempty=v=>typeof v==='string'&&v.trim().length>0;
const qualities=['GO','NO_GO','UNDETERMINED'];
export function isDashboardResponse(value,scope){
 if(!value||!scope||!nonempty(scope.tenantId)||!nonempty(scope.projectId)||value.tenantId!==scope.tenantId||value.projectId!==scope.projectId||!Array.isArray(value.tasks)||value.tasks.length>1000||value.totalTasks!==value.tasks.length||!value.counts)return false;
 const counts={GO:0,NO_GO:0,UNDETERMINED:0},seen=new Set();
 for(const t of value.tasks){
  if(!t||!nonempty(t.runId)||!nonempty(t.key)||!['architecte','eclaireur','sentinelle'].includes(t.agent)||!['pending','running','reconcile','completed'].includes(t.state)||!qualities.includes(t.quality))return false;
  if(t.expectedCommit!==null&&typeof t.expectedCommit!=='string')return false;
  if(t.receipt!==null&&(!nonempty(t.receipt)||! /^[a-f0-9]{40}$/.test(t.expectedCommit??'')))return false;
  if(t.quality!=='UNDETERMINED'&&(t.state!=='completed'||t.receipt===null))return false;
  const key=JSON.stringify([t.runId,t.key]);if(seen.has(key))return false;seen.add(key);counts[t.quality]++;
 }
 return qualities.every(q=>value.counts[q]===counts[q]);
}
