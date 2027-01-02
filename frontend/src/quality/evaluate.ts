export type State='PASS'|'FAIL'|'UNKNOWN'|'NOT_APPLICABLE';
export interface Criterion {id:string;mandatory:boolean;protected:boolean;allowNA:boolean;requiresEvidence:boolean}
export interface Reference {tenantId:string;version:string;criteria:Criterion[]}
export interface Evidence {tenantId:string;version:string;criterionId:string;artifactId:string;pointer:string}
export interface Answer {criterionId:string;state:State;reason?:string;evidence?:Evidence[]}
export function evaluate(ref:Reference,context:{tenantId:string;version:string;artifactId:string},answers:Answer[]){
 if(!context.tenantId||!context.version||!context.artifactId||ref.tenantId!==context.tenantId||ref.version!==context.version||!ref.criteria.length)throw new Error('INVALID_SCOPE');
 const ids=new Set<string>();for(const c of ref.criteria){if(!c.id||ids.has(c.id)||[c.mandatory,c.protected,c.allowNA,c.requiresEvidence].some(v=>typeof v!=='boolean')||(c.protected&&(!c.mandatory||c.allowNA)))throw new Error('INVALID_CRITERION');ids.add(c.id)}
 const map=new Map<string,Answer>();for(const a of answers){if(!ids.has(a.criterionId)||map.has(a.criterionId)||!['PASS','FAIL','UNKNOWN','NOT_APPLICABLE'].includes(a.state))throw new Error('INVALID_ANSWER');map.set(a.criterionId,a)}
 const results=ref.criteria.map(c=>{const a=map.get(c.id);let state:State=a?.state??'UNKNOWN';let reason='';
 if(state==='NOT_APPLICABLE'&&(!c.allowNA||c.protected||!a?.reason?.trim())){state='FAIL';reason='INVALID_NA'}
 if(state==='PASS'&&c.requiresEvidence&&!a?.evidence?.some(e=>e.tenantId===context.tenantId&&e.version===context.version&&e.criterionId===c.id&&e.artifactId===context.artifactId&&typeof e.pointer==='string'&&e.pointer.trim())){state='FAIL';reason='MISSING_EVIDENCE'}
 return {criterionId:c.id,state,reason,blocking:c.mandatory&&state!=='PASS'&&state!=='NOT_APPLICABLE'}});
 const applicable=results.filter(r=>r.state!=='NOT_APPLICABLE');const passed=applicable.filter(r=>r.state==='PASS').length;
 return {tenantId:context.tenantId,version:context.version,artifactId:context.artifactId,results,score:applicable.length?100*passed/applicable.length:null,gate:results.some(r=>r.blocking)||!applicable.length?'BLOCKED':'CRITERIA_SATISFIED',qualification:'NOT_EXECUTED' as const};
}
