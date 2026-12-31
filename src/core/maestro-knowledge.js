// MAE-008 — exact-match qualified knowledge, private tenant scope.
const valid=v=>typeof v==='string'&&v.trim().length>0&&v.length<=256;
export function createKnowledgeBase({tenantId}){
 if(!valid(tenantId))throw Error('Tenant invalide.');
 const records=new Map();
 function add({tenantId:tenant,id,signature,component,version,solutionRef,evidenceRef,authorId,qualifierId,qualified}){
  if(tenant!==tenantId||![id,signature,component,version,solutionRef,evidenceRef,authorId,qualifierId].every(valid)||authorId===qualifierId||qualified!==true||records.has(id))throw Error('Capitalisation non autorisée.');
  records.set(id,{id,tenantId,signature,component,version,solutionRef,evidenceRef,authorId,qualifierId,active:true});
 }
 function find({tenantId:tenant,signature,component,version}){
  if(tenant!==tenantId||![signature,component,version].every(valid))throw Error('Recherche hors périmètre ou invalide.');
  const matches=[...records.values()].filter(r=>r.active&&r.signature===signature&&r.component===component&&r.version===version);
  return structuredClone({status:matches.length===1?'candidate':matches.length?'ambiguous':'miss',matches,requiresRequalification:true});
 }
 function withdraw({tenantId:tenant,id}){if(tenant!==tenantId||!records.has(id))throw Error('Retrait non autorisé.');records.get(id).active=false;}
 return Object.freeze({add,find,withdraw});
}
