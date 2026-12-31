// MAE-019 — read-only local Atlas contract. No transport or cross-tenant raw data.
import {isNonNegativeSafeInteger as nat} from './validation-primitives.js';
const id=v=>typeof v==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,95}$/.test(v);
const runStates=['pending','testing','repair','qualification','qualified','blocked'];
const agentStates=['healthy','degraded','offline','stale','unknown'];
const permissions=new Set(['atlas:technical','atlas:costs','atlas:licenses']);
const alertCodes=new Set(['NO_HEARTBEAT','HEARTBEAT_STALE','REPORTED_DEGRADED','REPORTED_OFFLINE','RECENT_FAILURES','BLOCKED_RUNS','SEQUENCE_GAP','CAPACITY_REACHED']);
const sum=xs=>{const s=xs.reduce((a,b)=>a+b,0);if(!nat(s))throw Error('Somme invalide');return s;};
const projection=(obj,keys)=>{if(!obj||!keys.every(k=>nat(obj[k])))throw Error('Compteurs invalides');return Object.fromEntries(keys.map(k=>[k,obj[k]]));};
const key=(t,p,permission)=>JSON.stringify([t,p,permission]);
function grantsFor(grants,subjectId,now){
 if(!Array.isArray(grants)||grants.length>2048)throw Error('Autorisations invalides');
 const effective=new Map();
 for(const g of grants){
  if(!g||g.subjectId!==subjectId||g.revoked!==false||!nat(g.expiresAt)||g.expiresAt<=now||!id(g.tenantId)||!permissions.has(g.permission))continue;
  if(g.permission==='atlas:technical'?!id(g.projectId):g.projectId!==null)continue;
  const k=key(g.tenantId,g.projectId,g.permission);
  effective.set(k,{tenantId:g.tenantId,projectId:g.projectId,permission:g.permission});
 }
 return effective;
}
function technical(data,scope,now,maxAgeMs){
 if(!data||data.tenantId!==scope.tenantId||data.projectId!==scope.projectId||!nat(data.collectedAt)||data.collectedAt>now)throw Error('Source hors périmètre');
 const d=data.dashboard;
 if(!d||d.tenantId!==scope.tenantId||d.projectId!==scope.projectId||!Array.isArray(d.agents)||d.agents.length>256)throw Error('Tableau de bord invalide');
 const counts=projection(d.counts,runStates),totalRuns=sum(Object.values(counts));
 if(totalRuns!==d.totalRuns)throw Error('Total incohérent');
 const agents=[],seen=new Set();
 for(const a of d.agents){
  if(!a||!id(a.id)||typeof a.available!=='boolean'||seen.has(a.id))throw Error('Agent invalide');
  seen.add(a.id);agents.push({agentId:a.id,declaredAvailable:a.available});
 }
 let telemetry=null;
 if(data.telemetry!=null){
  const t=data.telemetry;
  if(t.tenantId!==scope.tenantId||t.projectId!==scope.projectId||t.schemaVersion!==1||!nat(t.observedAt)||t.observedAt>now||!Array.isArray(t.components)||t.components.length>256||!Array.isArray(t.alerts)||t.alerts.length>2048||!nat(t.runSamples)||typeof t.metricsIncomplete!=='boolean')throw Error('Télémétrie invalide');
  const states=projection(t.counts,agentStates),observed=new Map();
  for(const a of t.components){
   if(!a||!id(a.componentId)||!agentStates.includes(a.state)||observed.has(a.componentId))throw Error('Composant invalide');
   observed.set(a.componentId,a.state);
  }
  for(const state of agentStates)if(states[state]!==[...observed.values()].filter(s=>s===state).length)throw Error('États incohérents');
  const alertCount={};
  for(const a of t.alerts){
   if(!a||!alertCodes.has(a.code)||!(a.componentId===null?a.code==='CAPACITY_REACHED':observed.has(a.componentId)))throw Error('Alerte invalide');
   alertCount[a.code]=(alertCount[a.code]??0)+1;
  }
  const stale=now-t.observedAt>=maxAgeMs;
  telemetry={observedAt:t.observedAt,sourceState:stale?'stale':'recent',states:stale?null:states,runSamples:stale?null:t.runSamples,metricsIncomplete:stale?null:t.metricsIncomplete,alerts:stale?null:alertCount};
  for(const a of agents)a.observedState=stale?'unknown':observed.get(a.agentId)??'unknown';
 }else for(const a of agents)a.observedState='unknown';
 const stale=now-data.collectedAt>=maxAgeMs;
 // Stale source must not masquerade as current availability or current counters.
 if(stale)return {...scope,state:'stale',collectedAt:data.collectedAt,runs:null,agents:null,telemetry:null,attention:true};
 return {...scope,state:'available',collectedAt:data.collectedAt,runs:{total:totalRuns,counts},agents,telemetry,attention:counts.blocked>0||agents.length===0||agents.some(a=>!a.declaredAvailable||a.observedState!=='healthy')||telemetry===null||telemetry.sourceState==='stale'||telemetry.metricsIncomplete===true||['degraded','offline','stale','unknown'].some(k=>(telemetry.states?.[k]??0)>0)||Object.keys(telemetry.alerts??{}).length>0};
}
function budget(envelope,tenantId){
 if(!envelope||envelope.tenantId!==tenantId||!nat(envelope.collectedAt))throw Error('Source hors périmètre');
 const data=envelope.budget;
 if(!data||data.tenantId!==tenantId||!id(data.periodId)||![data.limitCents,data.spentCents,data.reservedCents].every(nat))throw Error('Budget invalide');
 const consumed=sum([data.spentCents,data.reservedCents]);
 return {state:'available',collectedAt:envelope.collectedAt,periodId:data.periodId,limitCents:data.limitCents,spentCents:data.spentCents,reservedCents:data.reservedCents,remainingCents:Math.max(0,data.limitCents-consumed),attention:consumed>=data.limitCents};
}
function licenses(envelope,tenantId){
 if(!envelope||envelope.tenantId!==tenantId||!nat(envelope.collectedAt))throw Error('Source hors périmètre');
 const data=envelope.licenses;
 if(!Array.isArray(data)||data.length>256)throw Error('Licences invalides');
 const products=[],seen=new Set();
 for(const l of data){
  if(!l||l.schemaVersion!==1||l.tenantId!==tenantId||!id(l.productId)||seen.has(l.productId)||!['ACTIVE','LICENSE_REVOKED','LICENSE_SUSPENDED','LICENSE_NOT_STARTED','LICENSE_EXPIRED','QUOTA_PERIOD_INACTIVE'].includes(l.state)||!nat(l.validUntil)||!Array.isArray(l.features)||l.features.length>128)throw Error('Licence invalide');
  seen.add(l.productId);
  if(l.features.some(f=>!f||!(f.remainingUnits===null||nat(f.remainingUnits))))throw Error('Quota invalide');
  products.push({productId:l.productId,state:l.state,validUntil:l.validUntil,exhaustedFeatures:l.features.filter(f=>f.remainingUnits===0).length});
 }
 return {state:'available',collectedAt:envelope.collectedAt,products,attention:products.some(l=>l.state!=='ACTIVE'||l.exhaustedFeatures>0)};
}
const unavailable=()=>({state:'unavailable',attention:true});
export function createAtlasApi({loadGrants,loadTechnical,loadBudget,loadLicenses,clock=Date.now,maxAgeMs=300000}={}){
 if(![loadGrants,loadTechnical,loadBudget,loadLicenses,clock].every(f=>typeof f==='function')||!nat(maxAgeMs)||maxAgeMs===0)throw Error('Configuration Atlas invalide');
 return Object.freeze({async handle({version,method,path,principal}={}){
  const fail=(status,error)=>({status,body:{version:1,error}});
  if(version!==1)return fail(400,'UNSUPPORTED_VERSION');
  if(path!=='/v1/atlas/overview')return fail(404,'NOT_FOUND');
  if(method!=='GET')return fail(405,'METHOD_NOT_ALLOWED');
  if(!id(principal?.subjectId))return fail(401,'UNAUTHENTICATED');
  if(principal.central!==true||principal.mfaVerified!==true)return fail(403,'FORBIDDEN');
  const subjectId=principal.subjectId;
  let previous=-1;
  const time=()=>{const t=clock();if(!nat(t)||t<previous)throw Error('Horloge invalide');previous=t;return t;};
  try{
   time();
   const raw=await loadGrants({subjectId});
   const initial=grantsFor(raw,subjectId,time());
   const scopes=[...initial.values()].filter(g=>g.permission==='atlas:technical');
   if(scopes.length>256)return fail(400,'SCOPE_LIMIT');
   const used=new Set(),projects=[],tenants=[];
   for(const g of scopes){
    const scope={tenantId:g.tenantId,projectId:g.projectId};
    used.add(key(g.tenantId,g.projectId,g.permission));
    try{const data=await loadTechnical({...scope});projects.push(technical(data,scope,time(),maxAgeMs));}
    catch{projects.push({...scope,...unavailable(),collectedAt:null,runs:null,agents:null,telemetry:null});}
   }
   for(const tenantId of new Set(scopes.map(s=>s.tenantId))){
    const row={tenantId,budget:{state:'not_authorized'},licenses:{state:'not_authorized'}};
    for(const [permission,load,project,field] of [['atlas:costs',loadBudget,budget,'budget'],['atlas:licenses',loadLicenses,licenses,'licenses']]){
     const k=key(tenantId,null,permission);
     if(!initial.has(k))continue;
     used.add(k);
     try{const result=project(await load({tenantId}),tenantId);if(result.collectedAt>time())throw Error('Horodatage futur');row[field]=result;}catch{row[field]=unavailable();}
    }
    tenants.push(row);
   }
   // Re-resolve rights after all asynchronous collection; never return stale privileges.
   const refreshed=await loadGrants({subjectId}),observedAt=time();
   const final=grantsFor(refreshed,subjectId,observedAt);
   if([...used].some(k=>!final.has(k)))return fail(403,'AUTHORIZATION_CHANGED');
   // Earlier project snapshots may have aged during collection.
   for(const p of projects)if(p.state==='available'){
    if(observedAt-p.collectedAt>=maxAgeMs){p.state='stale';p.runs=null;p.agents=null;p.telemetry=null;p.attention=true;}
    else if(p.telemetry?.sourceState==='recent'&&observedAt-p.telemetry.observedAt>=maxAgeMs){
     p.telemetry={...p.telemetry,sourceState:'stale',states:null,runSamples:null,metricsIncomplete:null,alerts:null};
     for(const a of p.agents)a.observedState='unknown';p.attention=true;
    }
   }
   for(const t of tenants)for(const field of ['budget','licenses'])if(t[field].state==='available'&&observedAt-t[field].collectedAt>=maxAgeMs)t[field]={state:'stale',collectedAt:t[field].collectedAt,attention:true};
   return {status:200,body:{version:1,data:{observedAt,summary:{visibleProjects:projects.length,availableProjects:projects.filter(p=>p.state==='available').length,attentionProjects:projects.filter(p=>p.attention).length},projects,tenants}}};
  }catch{return fail(500,'INTERNAL_ERROR');}
 }});
}
