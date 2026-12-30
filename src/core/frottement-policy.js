// ISO calendar dates, inclusive start, exclusive end; no implicit timezone.
function date(v){
 if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new Error('Invalid date');
 const d=new Date(v+'T00:00:00Z');
 if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==v) throw new Error('Invalid date');
 return v;
}
export function resolveFrottementPolicy(versions,asOf){
 date(asOf);
 if(!Array.isArray(versions)||!versions.length) throw new Error('Missing policies');
 const ids=new Set();
 const sorted=versions.map(v=>{
 if(!v||typeof v.id!=='string'||!v.id.trim()||ids.has(v.id)||!v.policy||typeof v.policy!=='object'||Array.isArray(v.policy)) throw new Error('Invalid policy version');
 ids.add(v.id);date(v.from);if(v.to!==null){date(v.to);if(v.to<=v.from)throw new Error('Invalid interval');}
 return v;
 }).sort((a,b)=>a.from.localeCompare(b.from));
 for(let n=1;n<sorted.length;n++)if(sorted[n-1].to===null||sorted[n-1].to>sorted[n].from)throw new Error('Overlapping policies');
 const selected=sorted.find(v=>v.from<=asOf&&(v.to===null||asOf<v.to));
 if(!selected)throw new Error('No applicable policy');
 return {id:selected.id,policy:JSON.parse(JSON.stringify(selected.policy))};
}
