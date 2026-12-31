export interface DashboardScope {tenantId:string;projectId:string}
export interface DashboardTask {runId:string;key:string;agent:'architecte'|'eclaireur'|'sentinelle';state:'pending'|'running'|'reconcile'|'completed';quality:'GO'|'NO_GO'|'UNDETERMINED';expectedCommit:string|null;receipt:string|null}
export interface DashboardResponse extends DashboardScope {tasks:DashboardTask[];totalTasks:number;counts:Record<DashboardTask['quality'],number>}
const nonempty=(v:unknown):v is string=>typeof v==='string'&&v.trim().length>0;
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const qualities=['GO','NO_GO','UNDETERMINED'] as const;
export function isDashboardResponse(value:unknown,scope:DashboardScope):value is DashboardResponse{
 if(!record(value)||!nonempty(scope.tenantId)||!nonempty(scope.projectId)||value['tenantId']!==scope.tenantId||value['projectId']!==scope.projectId||!Array.isArray(value['tasks'])||value['tasks'].length>1000||value['totalTasks']!==value['tasks'].length||!record(value['counts']))return false;
 const counts={GO:0,NO_GO:0,UNDETERMINED:0},seen=new Set<string>();
 for(const t of value['tasks']){
  if(!record(t)||!nonempty(t['runId'])||!nonempty(t['key'])||!['architecte','eclaireur','sentinelle'].includes(String(t['agent']))||!['pending','running','reconcile','completed'].includes(String(t['state']))||typeof t['agent']!=='string'||typeof t['state']!=='string'||!qualities.some(q=>q===t['quality']))return false;
  if(t['expectedCommit']!==null&&typeof t['expectedCommit']!=='string')return false;
  if(t['receipt']!==null&&(!nonempty(t['receipt'])||! /^[a-f0-9]{40}$/.test(String(t['expectedCommit']??''))))return false;
  if(t['quality']!=='UNDETERMINED'&&(t['state']!=='completed'||t['receipt']===null))return false;
  const key=JSON.stringify([t['runId'],t['key']]);if(seen.has(key))return false;seen.add(key);counts[t['quality'] as DashboardTask['quality']]++;
 }
 const actual=value['counts'];return qualities.every(q=>actual[q]===counts[q]);
}
