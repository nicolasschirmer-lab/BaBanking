// Portable anomaly lifecycle. Local declared evidence only; identity and storage must be secured by the host.
import {isNonEmptyString as txt,isNonNegativeSafeInteger as rev} from './validation-primitives.js';
const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const exact=(v,keys)=>obj(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const states=['Ouverte','À rejouer','Clôturée'];
const priorities=['P1','P2','P3'];
export const anomalyAssignees=Object.freeze(['architecte','eclaireur','sentinelle','maestro','regula']);
const owners=v=>v===null||anomalyAssignees.includes(v);
const failures=['Échec','Bloqué'];
const eventFields=['action','at','revision','actor','state','failureStatus','replayRevision'];
const stateFields=['status','assignee','correction','fixedAt','replayEvidence'];
const iso=v=>typeof v==='string'&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString()===v;
const actor=v=>txt(v)&&v.length<=128;
const MAX_EVENTS=10000;
const same=(a,b,keys=stateFields)=>keys.every(k=>a[k]===b[k]);
const snapshot=(a,assignee=null)=>({status:a.status,assignee,correction:a.correction,fixedAt:a.fixedAt,replayEvidence:a.replayEvidence});
function validState(s,revision){
 return exact(s,stateFields)&&states.includes(s.status)&&owners(s.assignee)&&typeof s.correction==='string'&&typeof s.replayEvidence==='string'&&(s.fixedAt===null||rev(s.fixedAt)&&s.fixedAt<=revision)&&(s.status==='Ouverte'||txt(s.correction)&&s.fixedAt!==null)&&(s.status!=='Clôturée'||txt(s.replayEvidence));
}
function validateTracking(a,revision){
 if(a.tracking===undefined)return;
 const t=a.tracking;
 if(!exact(t,['schemaVersion','events'])||t.schemaVersion!==1||!Array.isArray(t.events)||t.events.length===0||t.events.length>MAX_EVENTS)throw Error('Historique anomalie invalide.');
 let previous=null;
 for(const e of t.events){
  if(!exact(e,eventFields)||!validState(e.state,revision))throw Error('Événement anomalie invalide.');
  const s=e.state,b=previous?.state,base=e.action==='baseline';
  if(base){
   if(previous||e.at!==null||e.actor!==null||e.revision!==null||e.failureStatus!==null||e.replayRevision!==null||s.assignee!==null)throw Error('Reprise historique invalide.');
  }else{
   if(!iso(e.at)||!actor(e.actor)||!rev(e.revision)||e.revision>revision||s.fixedAt!==null&&s.fixedAt>e.revision||previous?.at!==null&&previous?.at!==undefined&&(e.at<previous.at||e.revision<=previous.revision))throw Error('Chronologie anomalie invalide.');
   const fail=['detected','failure','reopened'].includes(e.action);
   if(fail?!failures.includes(e.failureStatus):e.failureStatus!==null)throw Error('Événement de résultat invalide.');
   if(e.action!=='closed'&&e.replayRevision!==null)throw Error('Preuve anormale.');
   if(!b){
    if(!['declared','detected'].includes(e.action)||((e.action==='detected')!==a.id.startsWith('AUTO-'))||!same(s,{status:'Ouverte',assignee:null,correction:'',fixedAt:null,replayEvidence:''}))throw Error('Création anomalie invalide.');
   }else if(e.action==='assigned'){
    if(b.status==='Clôturée'||b.assignee===s.assignee||!same(s,b,['status','correction','fixedAt','replayEvidence']))throw Error('Affectation invalide.');
   }else if(e.action==='failure'){
    if(!a.id.startsWith('AUTO-')||b.status!=='Ouverte'||!same(s,b))throw Error('Échec répété invalide.');
   }else if(e.action==='corrected'){
    if(b.status!=='Ouverte'||s.status!=='À rejouer'||!txt(s.correction)||s.fixedAt!==e.revision||s.replayEvidence!==''||s.assignee!==b.assignee)throw Error('Correction invalide.');
   }else if(e.action==='closed'){
    if(b.status!=='À rejouer'||s.status!=='Clôturée'||!same(s,b,['assignee','correction','fixedAt'])||!txt(s.replayEvidence)||!rev(e.replayRevision)||e.replayRevision<=b.fixedAt||e.replayRevision>=e.revision)throw Error('Clôture invalide.');
   }else if(e.action==='reopened'){
    if(!['À rejouer','Clôturée'].includes(b.status)||!same(s,{status:'Ouverte',assignee:b.assignee,correction:'',fixedAt:null,replayEvidence:''}))throw Error('Réouverture invalide.');
   }else throw Error('Transition anomalie inconnue.');
  }
  previous=e;
 }
 if(!same(previous.state,snapshot(a,previous.state.assignee)))throw Error('État et historique anomalie divergents.');
}
export function validateAnomalies(p){
 const revision=p.qualityRevision===undefined?0:p.qualityRevision;
 const anomalies=p.anomalies===undefined?[]:p.anomalies;
 if(!rev(revision)||!Array.isArray(anomalies)||!Array.isArray(p.backlog))throw Error('Registre anomalies invalide.');
 const refs=new Set(p.backlog.map(x=>x.ref)),ids=new Set();
 for(const a of anomalies){
  if(!obj(a)||!txt(a.id)||ids.has(a.id)||!refs.has(a.ref)||!txt(a.title)||!priorities.includes(a.priority)||!validState(snapshot(a),revision))throw Error('Anomalie invalide ou référence orpheline.');
  validateTracking(a,revision);ids.add(a.id);
 }
 return anomalies;
}
function nextRevision(p){const n=(p.qualityRevision??0)+1;if(!rev(n))throw Error('Révision invalide.');return n;}
export function touch(p){const n=nextRevision(p);p.qualityRevision=n;return n;}
function context(meta,defaultActor){
 const at=meta?.at??new Date().toISOString(),who=meta?.actor??defaultActor;
 if(!iso(at)||!actor(who))throw Error('Contexte de suivi invalide.');
 return {at,actor:who};
}
function tracked(a,patch,action,revision,meta,{assignedTo,failureStatus=null,replayRevision=null,created=false}={}){
 const previous=a.tracking?.events??(created?[]:[{action:'baseline',at:null,revision:null,actor:null,state:snapshot(a),failureStatus:null,replayRevision:null}]);
 if(previous.length>=MAX_EVENTS)throw Error('Capacité historique atteinte.');
 const next={...a,...patch};
 const assignee=assignedTo===undefined?(previous.at(-1)?.state.assignee??null):assignedTo;
 const e={action,...meta,revision,state:snapshot(next,assignee),failureStatus,replayRevision};
 next.tracking={schemaVersion:1,events:[...previous,e]};
 validateTracking(next,revision);
 return next;
}
function commitAnomalies(p,next,revision){
 // Validate proposed state before mutating caller data. The original objects remain intact on failure.
 validateAnomalies({...p,qualityRevision:revision,anomalies:next});
 p.qualityRevision=revision;p.anomalies=next;
}
export function reportAnomaly(p,input,meta){
 const old=validateAnomalies(p);
 if(!input||!p.backlog.some(x=>x.ref===input.ref)||!txt(input.id)||input.id.startsWith('AUTO-')||!txt(input.title)||!priorities.includes(input.priority)||old.some(a=>a.id===input.id))throw Error('Anomalie invalide ou déjà présente.');
 const revision=nextRevision(p),a={id:input.id,ref:input.ref,title:input.title,priority:input.priority,status:'Ouverte',correction:'',fixedAt:null,replayEvidence:''};
 const next=tracked(a,{},'declared',revision,context(meta,'local'),{created:true});
 commitAnomalies(p,[...old,next],revision);
}
export function afterResult(p,ref,testStatus,meta){
 const old=validateAnomalies(p);
 if(!failures.includes(testStatus)){p.anomalies??=[];return;}
 if(!p.backlog.some(x=>x.ref===ref))throw Error('Exigence introuvable.');
 const id='AUTO-'+ref,revision=p.qualityRevision??0,who=context(meta,'resultat-recette');
 let found=false;
 const next=old.map(a=>{
  if(a.ref!==ref)return a;
  if(a.id===id)found=true;
  const opts={failureStatus:testStatus};
  if(a.status!=='Ouverte')return tracked(a,{status:'Ouverte',correction:'',fixedAt:null,replayEvidence:''},'reopened',revision,who,opts);
  return a.id===id?tracked(a,{},'failure',revision,who,opts):a;
 });
 if(!found){
  const a={id,ref,title:'Recette '+testStatus+' — '+ref,priority:'P1',status:'Ouverte',correction:'',fixedAt:null,replayEvidence:''};
  next.push(tracked(a,{},'detected',revision,who,{created:true,failureStatus:testStatus}));
 }
 commitAnomalies(p,next,revision);
}
function change(p,id,action,prepare,meta){
 const old=validateAnomalies(p),a=old.find(x=>x.id===id);
 if(!a)throw Error('Anomalie introuvable.');
 const revision=nextRevision(p),plan=prepare(a,revision);
 if(plan===null)return;
 const next=tracked(a,plan.patch,action,revision,context(meta,'local'),plan.options);
 commitAnomalies(p,old.map(x=>x===a?next:x),revision);
}
export function assignAnomaly(p,id,assignee,meta){
 if(!owners(assignee))throw Error('Agent inconnu.');
 change(p,id,'assigned',a=>{
  if(a.status==='Clôturée')throw Error('Anomalie clôturée.');
  if((a.tracking?.events.at(-1).state.assignee??null)===assignee)return null;
  return {patch:{},options:{assignedTo:assignee}};
 },meta);
}
export function markFixed(p,id,correction,meta){
 change(p,id,'corrected',(a,revision)=>{
  if(a.status!=='Ouverte'||!txt(correction))throw Error('Anomalie ouverte et correction requises.');
  return {patch:{status:'À rejouer',correction:correction.trim(),fixedAt:revision,replayEvidence:''},options:{}};
 },meta);
}
export function closeAfterReplay(p,id,meta){
 change(p,id,'closed',a=>{
  if(a.status!=='À rejouer')throw Error('Anomalie à rejouer requise.');
  const x=p.backlog.find(x=>x.ref===a.ref);
  if(!x||x.test?.status!=='Réussi'||!txt(x.test.evidence)||!rev(x.testRevision)||x.testRevision<=a.fixedAt||x.testRevision>(p.qualityRevision??0))throw Error('Nouveau résultat réussi avec preuve après correction obligatoire.');
  return {patch:{status:'Clôturée',replayEvidence:x.test.evidence},options:{replayRevision:x.testRevision}};
 },meta);
}
const age=(a,asOfMs)=>{
 const first=a.tracking?.events[0],createdAt=first?.action==='baseline'?null:first?.at??null;
 return {createdAt,ageDays:createdAt!==null&&Date.parse(createdAt)<=asOfMs&&a.status!=='Clôturée'?Math.floor((asOfMs-Date.parse(createdAt))/86400000):null};
};
function trackingFacts(a,asOfMs){
 if(!rev(asOfMs))throw Error('Date de synthèse invalide.');
 const events=a.tracking?.events??[];
 return {...age(a,asOfMs),assignee:events.at(-1)?.state.assignee??null,reopenedObserved:events.filter(e=>e.action==='reopened').length,historyComplete:events.length>0&&events[0].action!=='baseline'};
}
export function anomalyDetails(a,asOfMs=Date.now()){return {...trackingFacts(a,asOfMs),events:structuredClone(a.tracking?.events??[])};}
function emptyCounts(){return {total:0,open:0,awaitingReplay:0,closed:0,criticalOpen:0,unassignedOpen:0,reopenedObserved:0,unknownOpenAge:0,legacyHistory:0,oldestOpenDays:null};}
function addCounts(c,d){
 for(const key of Object.keys(c))if(key==='oldestOpenDays'){if(d[key]!==null)c[key]=c[key]===null?d[key]:Math.max(c[key],d[key]);}
 else c[key]+=d[key];
}
export function aggregateAnomalyCounts(values){
 if(!Array.isArray(values))throw Error('Synthèses anomalies invalides.');
 const total=emptyCounts(),keys=Object.keys(total);
 for(const v of values){
  if(!exact(v,keys)||!keys.every(k=>k==='oldestOpenDays'?v[k]===null||rev(v[k]):rev(v[k]))||v.open+v.closed!==v.total||v.awaitingReplay>v.open||v.criticalOpen>v.open||v.unassignedOpen>v.open||v.unknownOpenAge>v.open||v.legacyHistory>v.total||(v.oldestOpenDays===null)!==(v.unknownOpenAge===v.open))throw Error('Compteurs anomalies incohérents.');
  addCounts(total,v);
  if(!keys.every(k=>k==='oldestOpenDays'?total[k]===null||rev(total[k]):rev(total[k])))throw Error('Compteurs anomalies hors plage.');
 }
 return total;
}
export function projectAnomalySummary(project,asOfMs=Date.now()){
 if(!txt(project?.id)||!rev(asOfMs))throw Error('Contexte de synthèse invalide.');
 const anomalies=validateAnomalies(project),counts=emptyCounts(),rows=[];
 for(const a of anomalies){
  const d=trackingFacts(a,asOfMs),open=a.status!=='Clôturée';
  const c={total:1,open:Number(open),awaitingReplay:Number(a.status==='À rejouer'),closed:Number(!open),criticalOpen:Number(open&&a.priority==='P1'),unassignedOpen:Number(open&&d.assignee===null),reopenedObserved:d.reopenedObserved,unknownOpenAge:Number(open&&d.ageDays===null),legacyHistory:Number(!d.historyComplete),oldestOpenDays:d.ageDays};
  addCounts(counts,c);
  rows.push({projectId:project.id,id:a.id,ref:a.ref,title:a.title,priority:a.priority,status:a.status,assignee:d.assignee,ageDays:d.ageDays,reopenedObserved:d.reopenedObserved,historyComplete:d.historyComplete});
 }
 return {projectId:project.id,counts,rows};
}
export function buildAnomalyPortfolio(projects,asOfMs=Date.now()){
 if(!Array.isArray(projects)||!rev(asOfMs))throw Error('Portefeuille anomalies invalide.');
 const ids=new Set(),counts=emptyCounts(),summaries=[],rows=[];
 for(const p of projects){
  if(!p||!txt(p.id)||!txt(p.name)||ids.has(p.id))throw Error('Projet invalide ou dupliqué.');
  ids.add(p.id);const s=projectAnomalySummary(p,asOfMs);addCounts(counts,s.counts);
  summaries.push({projectId:p.id,name:p.name,counts:s.counts});
  rows.push(...s.rows.map(r=>({...r,projectName:p.name})));
 }
 return {asOfMs,counts,projects:summaries,rows};
}

// Record a fresh replay without changing the delivery status or other requirement fields.
// A failure uses the existing automatic reopening/detection mechanism.
export function recordRequirementReplay(p,id,result,meta){
 const anomaly=validateAnomalies(p).find(a=>a.id===id);
 if(!anomaly||anomaly.status!=='À rejouer'||!result||!['Réussi','Échec','Bloqué'].includes(result.status)||!txt(result.evidence))throw Error('Rejeu ou preuve invalide.');
 if(p.backlog.filter(x=>x.ref===anomaly.ref).length!==1)throw Error('Référence de rejeu ambiguë.');
 const who=context(meta,'eclaireur');
 const draft={...p},revision=touch(draft);
 draft.backlog=p.backlog.map(x=>x.ref===anomaly.ref?{...x,test:{status:result.status,evidence:result.evidence.trim()},testRevision:revision}:x);
 afterResult(draft,anomaly.ref,result.status,who);
 validateAnomalies(draft);
 p.qualityRevision=draft.qualityRevision;p.backlog=draft.backlog;p.anomalies=draft.anomalies;
 return revision;
}
