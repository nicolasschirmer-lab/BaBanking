import {createHash,randomUUID} from 'node:crypto';
import {mkdir,readFile,open,rename,unlink} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';

const sha = bytes=>createHash('sha256').update(bytes).digest('hex');
const assert=(ok,msg)=>{if(!ok)throw new Error(msg);};
const own=(o,k)=>Object.hasOwn(o,k);
const iso=v=>typeof v==='string' && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString()===v;
const idOk=v=>typeof v==='string' && /^[A-Z][A-Z0-9-]{0,63}$/.test(v);
const digestOk=v=>typeof v==='string' && /^[a-f0-9]{64}$/.test(v);
const hosts=new Set(['www.banque-france.fr','acpr.banque-france.fr','www.legifrance.gouv.fr','www.economie.gouv.fr']);
export const MAX_BYTES=2*1024*1024;
export const emptyState=()=>({schemaVersion:1,sources:{},snapshots:{},journal:[]});

function checkedUrl(raw){
  const u=new URL(raw);
  assert(u.protocol==='https:' && hosts.has(u.hostname) && !u.username && !u.password && !u.port && !u.hash,'URL hors catalogue sécurisé');
  return u.href;
}
function validateSource(s){
  assert(s && idOk(s.id) && typeof s.title==='string' && s.title && typeof s.nature==='string' && s.nature,'Source invalide');
  checkedUrl(s.url);
  assert(Array.isArray(s.applications)&&s.applications.length&&s.applications.every(x=>typeof x==='string'&&x),'Impact manquant');
  assert(Number.isSafeInteger(s.freshHours)&&s.freshHours>0,'Délai de fraîcheur invalide');
}
export function validateState(state) {
  assert(state?.schemaVersion===1 && state.sources && typeof state.sources==='object' && !Array.isArray(state.sources) && state.snapshots && typeof state.snapshots==='object' && !Array.isArray(state.snapshots) && Array.isArray(state.journal),'Format du registre inconnu');
  for(const [digest, snap] of Object.entries(state.snapshots)){
    assert(digestOk(digest)&&typeof snap?.bodyBase64==='string' && Number.isSafeInteger(snap.byteLength)&&snap.byteLength>0&&snap.byteLength<=MAX_BYTES,'Instantané invalide');
    const bytes=Buffer.from(snap.bodyBase64,'base64');
    assert(bytes.length===snap.byteLength&&bytes.toString('base64')===snap.bodyBase64&&sha(bytes)===digest,'Intégrité de l’instantané compromise');
  }
  for(const [id,s] of Object.entries(state.sources)){
    assert(idOk(id)&&s&&iso(s.lastAttemptOn)&&['OK','ERROR'].includes(s.health),'État source invalide');
    checkedUrl(s.url);
    if(s.lastSuccessful){
      assert(iso(s.lastSuccessful.on)&&s.lastSuccessful.on<=s.lastAttemptOn&&own(state.snapshots,s.lastSuccessful.digest),'Référence source invalide');
    }
    if(s.health==='OK') assert(s.lastSuccessful&&s.lastSuccessful.on===s.lastAttemptOn,'Succès sans preuve');
  }
  const lastBySource=new Map();
  for(let i=0;i<state.journal.length;i++){
    const e=state.journal[i];
    assert(e?.seq===i+1&&idOk(e.sourceId)&&own(state.sources,e.sourceId)&&iso(e.observedOn)&&['BASELINE','CHANGED','UNCHANGED','NOT_MODIFIED','ERROR'].includes(e.type),'Journal invalide');
    assert(!lastBySource.has(e.sourceId)||lastBySource.get(e.sourceId).observedOn<=e.observedOn,'Chronologie du journal invalide');
    if(e.digest!==null)assert(own(state.snapshots,e.digest),'Preuve du journal absente');
    if(e.previousDigest!==null)assert(own(state.snapshots,e.previousDigest),'Preuve précédente absente');
    if(e.type==='CHANGED') assert(e.digest&&e.previousDigest&&e.digest!==e.previousDigest&&e.candidate?.status==='REVIEW_REQUIRED'&&e.candidate?.activatesRule===false,'Candidat invalide');
    lastBySource.set(e.sourceId,e);
  }
  for(const [id,s] of Object.entries(state.sources)){
    const last=lastBySource.get(id);
    assert(last&&last.observedOn===s.lastAttemptOn && (last.type==='ERROR')===(s.health==='ERROR'),'Dernier événement incohérent');
    const success=state.journal.findLast(e=>e.sourceId===id&&e.type!=='ERROR');
    assert((!success&&!s.lastSuccessful)||(success&&s.lastSuccessful?.digest===success.digest&&s.lastSuccessful?.on===success.observedOn),'Dernier succès incohérent');
  }
  return state;
}
async function boundedBody(response){
  const declared=response.headers.get('content-length');
  if(declared!==null){assert(/^\d+$/.test(declared)&&Number(declared)<=MAX_BYTES,'Taille déclarée excessive ou invalide');}
  assert(response.body,'Corps absent');
  const chunks=[];let total=0;
  try {
    for await(const chunk of response.body){
      total+=chunk.length;
      assert(total<=MAX_BYTES,'Taille maximale dépassée');
      chunks.push(Buffer.from(chunk));
    }
  } catch(e){try{await response.body.cancel();}catch{}throw e;}
  assert(total>0,'Corps vide');
  return Buffer.concat(chunks,total);
}
const message=e=>String(e?.message||e).replace(/\s+/g,' ').slice(0,250);
const pushEvent=(state,e)=>{const entry={seq:state.journal.length+1,...e};state.journal.push(entry);return structuredClone(entry);};
export async function collectSource(state,source,{fetchImpl=globalThis.fetch,now=()=>new Date().toISOString(),timeoutMs=12000}={}){
  validateSource(source);
  const observedOn=now();assert(iso(observedOn),'Horodatage invalide');
  const old=own(state.sources,source.id)?state.sources[source.id]:null;
  assert(!old||old.url===source.url,'Changement d’URL : créer une nouvelle source ou migrer explicitement');
  assert(!old||observedOn>=old.lastAttemptOn,'Collecte antidatée interdite');
  const oldSuccess=old?.lastSuccessful||null, previousDigest=oldSuccess?.digest||null;
  const base={sourceId:source.id,observedOn,url:source.url,previousDigest};
  const headers={'Accept':'text/html, application/xhtml+xml','User-Agent':'Regula-Watch/0.2 (veille; une collecte par source et exécution)'};
  if(oldSuccess?.etag)headers['If-None-Match']=oldSuccess.etag;
  if(oldSuccess?.lastModified)headers['If-Modified-Since']=oldSuccess.lastModified;
  try {
    const response=await fetchImpl(checkedUrl(source.url),{method:'GET',headers,redirect:'manual',signal:AbortSignal.timeout(timeoutMs)});
    let digest, type, metadata;
    if(response.status===304){
      assert(oldSuccess&&(oldSuccess.etag||oldSuccess.lastModified),'304 sans référence conditionnelle');
      digest=previousDigest;type='NOT_MODIFIED';
      metadata={etag:response.headers.get('etag')||oldSuccess.etag,lastModified:response.headers.get('last-modified')||oldSuccess.lastModified};
    }else{
      assert(response.status===200,'HTTP '+response.status+(response.status>=300&&response.status<400?' (redirection non suivie)':''));
      const contentType=(response.headers.get('content-type')||'').split(';')[0].trim().toLowerCase();
      assert(['text/html','application/xhtml+xml'].includes(contentType),'Type de document inattendu');
      const body=await boundedBody(response);digest=sha(body);
      type=!previousDigest?'BASELINE':digest===previousDigest?'UNCHANGED':'CHANGED';
      metadata={etag:response.headers.get('etag'),lastModified:response.headers.get('last-modified')};
      if(!own(state.snapshots,digest))state.snapshots[digest]={byteLength:body.length,bodyBase64:body.toString('base64')};
    }
    state.sources[source.id]={title:source.title,url:source.url,nature:source.nature,health:'OK',lastAttemptOn:observedOn,lastSuccessful:{on:observedOn,digest,...metadata}};
    const candidate=type==='CHANGED'?{id:'REG-CHANGE-'+(state.journal.length+1),status:'REVIEW_REQUIRED',activatesRule:false,applications:[...source.applications],sourceNature:source.nature,question:'Vérifier si la variation de contenu concerne une disposition applicable ou un simple changement éditorial.',publishedOn:null,effectiveOn:null}:null;
    return pushEvent(state,{...base,type,digest,candidate});
  }catch(e){
    state.sources[source.id]={title:source.title,url:source.url,nature:source.nature,health:'ERROR',lastAttemptOn:observedOn,lastSuccessful:oldSuccess};
    return pushEvent(state,{...base,type:'ERROR',digest:null,candidate:null,error:message(e)});
  }
}
export function summarize(state,sources,now=new Date().toISOString()){
  assert(iso(now),'Horodatage invalide');
  return sources.map(s=>{
    validateSource(s);const last=state.sources[s.id];
    const age=last?.lastSuccessful?(Date.parse(now)-Date.parse(last.lastSuccessful.on))/3600000:null;
    return {sourceId:s.id,title:s.title,health:!last?'NEVER_COLLECTED':last.health==='ERROR'?'ERROR':age<0?'CLOCK_INVALID':age>s.freshHours?'STALE':'OK',lastSuccessfulOn:last?.lastSuccessful?.on??null,ageHours:age===null?null:Math.round(age*100)/100,changes:state.journal.filter(e=>e.sourceId===s.id&&e.type==='CHANGED').length};
  });
}
export async function loadState(path){
  try{return validateState(JSON.parse(await readFile(path,'utf8')));}
  catch(e){if(e.code==='ENOENT')return emptyState();throw e;}
}
export async function saveState(path,state){
  validateState(state);const target=resolve(path);await mkdir(dirname(target),{recursive:true});
  const tmp=target+'.tmp-'+randomUUID();let f;
  try {
    f=await open(tmp,'wx',0o600);await f.writeFile(JSON.stringify(state)+'\n');await f.sync();await f.close();f=null;
    await rename(tmp,target);
  } catch(e){if(f)await f.close().catch(()=>{});await unlink(tmp).catch(()=>{});throw e;}
}
// One CLI process per state file. An interrupted writer leaves a lock to inspect.
export async function withLock(path,fn){
  const target=resolve(path);await mkdir(dirname(target),{recursive:true});
  const lock=target+'.lock';const handle=await open(lock,'wx',0o600);
  try{await handle.writeFile(String(process.pid));return await fn();}
  finally{await handle.close();await unlink(lock);}
}
