export function fallbackScopeKey(scope){
 const parts=[scope?.tenantId,scope?.projectId,scope?.runId];
 if(!parts.every(v=>typeof v==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(v)))throw Error('INVALID_SCOPE');
 return JSON.stringify(parts);
}
const collator=new Intl.Collator('en',{numeric:true});
const compare=(a,b)=>collator.compare(a,b)||(a<b?-1:a>b?1:0);
// Stable natural order; resume strictly after the last examined key, even if removed.
export function orderFallbackScan(entries,after=null){
 if(!Array.isArray(entries)||!(after===null||typeof after==='string'))throw Error('INVALID_SCAN');
 const unique=new Map();
 for(const entry of entries){const key=fallbackScopeKey(entry?.scope);if(!unique.has(key))unique.set(key,entry);}
 const keys=[...unique.keys()].sort(compare);
 if(after!==null){const i=keys.findIndex(k=>compare(k,after)>0);if(i>0)keys.push(...keys.splice(0,i));}
 return keys.map(key=>({key,entry:unique.get(key)}));
}
