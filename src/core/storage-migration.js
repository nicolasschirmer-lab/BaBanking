// Read-only migration preflight. No storage writes.
export function inspectLegacyStorage(storage) {
 const sources = {}, issues = [], projects = new Map();
 const read = key => {
  const raw = storage.getItem(key);
  if (raw === null) return null;
  try { const value = JSON.parse(raw); sources[key] = value; return value; }
  catch { issues.push({key, code:'INVALID_JSON'}); return null; }
 };
 for (const key of ['ba-v2','ba-banking-assistant-v1','ba-banking-assistant-v02']) {
  const value = read(key);
  if (!Object.hasOwn(sources,key)) continue;
  if (!value || !Array.isArray(value.projects)) { issues.push({key,code:'INVALID_PROJECTS'}); continue; }
  const seen = new Set();
  for (const p of value.projects) {
   if (!p || typeof p.id !== 'string' || !p.id.trim() || typeof p.name !== 'string' || !p.name.trim()) { issues.push({key,code:'INVALID_PROJECT'}); continue; }
   if (seen.has(p.id)) { issues.push({key,id:p.id,code:'DUPLICATE_PROJECT'}); continue; }
   seen.add(p.id);
   if (projects.has(p.id)) issues.push({key,id:p.id,code:'PROJECT_CONFLICT'});
   else projects.set(p.id,{key,project:p});
  }
 }
 for(let i=0;i<storage.length;i++){
  const key=storage.key(i);
  if(!key?.startsWith('ba-diagram-')) continue;
  const d=read(key), id=key.slice('ba-diagram-'.length);
  if(!projects.has(id) || id==='default') issues.push({key,code:'ORPHAN_DIAGRAM'});
  if(!d || !Array.isArray(d.nodes) || !Array.isArray(d.edges)){issues.push({key,code:'INVALID_DIAGRAM'});continue;}
  const ids=new Set();
  for(const n of d.nodes){
   if(!n || typeof n.id!=='string' || !n.id || ids.has(n.id) || typeof n.label!=='string' || !Number.isFinite(n.x) || !Number.isFinite(n.y)) issues.push({key,code:'INVALID_NODE'});
   else ids.add(n.id);
  }
  for(const e of d.edges) if(!e || !ids.has(e.a) || !ids.has(e.b)) issues.push({key,code:'INVALID_EDGE'});
 }
 return {sources,projectCount:projects.size,issues,ready:projects.size>0 && issues.length===0};
}
