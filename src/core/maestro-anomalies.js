// MAE-027 — scoped read-only anomaly overview, injected trusted source; not an HTTP server.
import {authorize} from './maestro-permissions.js';
import {projectAnomalySummary,aggregateAnomalyCounts} from './anomaly-registry.js';
import {isNonNegativeSafeInteger as nat} from './validation-primitives.js';
const id=v=>typeof v==='string'&&v.trim().length>0&&v.length<=256;
const failed=(status,error)=>({status,body:{version:1,error}});
export function createAnomalyOverviewApi({loadProject,resolveGrant,clock=Date.now}={}){
 if(![loadProject,resolveGrant,clock].every(f=>typeof f==='function'))throw Error('Configuration synthèse anomalies invalide.');
 return Object.freeze({async handle({version,method,path,principal,projectIds}={}){
  if(version!==1)return failed(400,'UNSUPPORTED_VERSION');
  if(path!=='/v1/anomalies/overview')return failed(404,'NOT_FOUND');
  if(method!=='GET')return failed(405,'METHOD_NOT_ALLOWED');
  if(!id(principal?.subjectId)||!id(principal?.tenantId))return failed(401,'UNAUTHENTICATED');
  if(!Array.isArray(projectIds)||projectIds.length>500||!projectIds.every(id)||new Set(projectIds).size!==projectIds.length)return failed(400,'INVALID_PROJECTS');
  const subjectId=principal.subjectId,tenantId=principal.tenantId,ids=[...projectIds];
  let last=-1;
  const time=()=>{const t=clock();if(!nat(t)||t<last)throw Error('Horloge invalide.');last=t;return t;};
  const request=projectId=>({subjectId,tenantId,projectId,action:'read',costCents:0});
  const readGrant=projectId=>resolveGrant({subjectId,tenantId,projectId,action:'read'});
  const allowed=(projectId,grant,nowMs)=>authorize({grant,request:request(projectId),nowMs}).allowed;
  async function currentAllowed(projectId){const grant=await readGrant(projectId);return allowed(projectId,grant,time());}
  try{
   time();
   for(const projectId of ids)if(!await currentAllowed(projectId))return failed(403,'FORBIDDEN');
   const snapshots=[];
   for(const projectId of ids){
    if(!await currentAllowed(projectId))return failed(403,'AUTHORIZATION_CHANGED');
    try{
     const x=await loadProject({tenantId,projectId});
     if(!x||x.tenantId!==tenantId||x.projectId!==projectId||x.project?.id!==projectId)throw Error('Source hors périmètre.');
     snapshots.push({projectId,project:structuredClone(x.project)});
    }catch{snapshots.push({projectId,project:null});}
   }
   const finalGrants=[];for(const projectId of ids)finalGrants.push(await readGrant(projectId));
   const observedAt=time(),projects=[];
   if(ids.some((projectId,i)=>!allowed(projectId,finalGrants[i],observedAt)))return failed(403,'AUTHORIZATION_CHANGED');
   for(const s of snapshots){
    try{
     if(!s.project)throw Error('Source indisponible.');
     // Only scoped counts leave the adapter: no names, titles, actors, correction or replay evidence.
     const {counts}=projectAnomalySummary(s.project,observedAt);
     projects.push({projectId:s.projectId,state:'available',counts});
    }catch{projects.push({projectId:s.projectId,state:'unavailable',counts:null});}
   }
   const available=projects.filter(p=>p.state==='available');
   return {status:200,body:{version:1,data:{tenantId,observedAt,requestedProjects:ids.length,availableProjects:available.length,unavailableProjects:ids.length-available.length,complete:ids.length===available.length,counts:available.length||ids.length===0?aggregateAnomalyCounts(available.map(p=>p.counts)):null,projects}}};
  }catch{return failed(500,'INTERNAL_ERROR');}
 }});
}
