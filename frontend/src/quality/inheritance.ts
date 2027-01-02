import type {Criterion,Reference} from './evaluate.ts';
export interface Overlay {tenantId:string;level:'client'|'project'|'team'|'sprint'|'pbi';version:string;criteria:Criterion[]}
const levels=['client','project','team','sprint','pbi'];
export function resolveReference(baseline:Reference,overlays:Overlay[],tenantId:string):Reference{
 if(!tenantId||baseline.tenantId!==tenantId||!baseline.version||!baseline.criteria.length)throw new Error('INVALID_BASELINE');
 const map=new Map<string,Criterion>();
 function validate(c:Criterion){if(!c.id||[c.mandatory,c.protected,c.allowNA,c.requiresEvidence].some(v=>typeof v!=='boolean')||(c.protected&&(!c.mandatory||c.allowNA)))throw new Error('INVALID_CRITERION')}
 for(const c of baseline.criteria){validate(c);if(map.has(c.id))throw new Error('DUPLICATE');map.set(c.id,{...c})}
 let last=-1;const versions=[baseline.version];
 for(const o of overlays){
 const level=levels.indexOf(o.level);
 if(o.tenantId!==tenantId||level<=last||!o.version)throw new Error('INVALID_OVERLAY');
 last=level;versions.push(o.level,o.version);const seen=new Set<string>();
 for(const c of o.criteria){validate(c);if(seen.has(c.id))throw new Error('DUPLICATE');seen.add(c.id);
 const old=map.get(c.id);
 if(!old)throw new Error('UNKNOWN_CRITERION');
 if(old.protected&&(!c.protected||!c.mandatory||c.allowNA||(old.requiresEvidence&&!c.requiresEvidence)))throw new Error('PROTECTED_CRITERION');
 if(!old.protected&&c.protected)throw new Error('EDITOR_AUTHORITY_REQUIRED');
 map.set(c.id,{...c});
 }}
 return {tenantId,version:JSON.stringify(versions),criteria:[...map.values()].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0)};
}
