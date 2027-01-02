import type {Reference} from './evaluate.ts';
export interface PublishedReference {referenceId:string;tenantId:string;version:string;publishedAt:string;publishedBy:string;snapshot:Reference}
export function publishReference(referenceId:string,ref:Reference,actor:string,now:string,history:readonly PublishedReference[]):PublishedReference{
 if(!referenceId.trim()||!ref.tenantId.trim()||!ref.version.trim()||!actor.trim()||!ref.criteria.length||!Number.isFinite(Date.parse(now)))throw new Error('INVALID_PUBLICATION');
 if(history.some(h=>h.referenceId===referenceId&&h.tenantId===ref.tenantId&&h.version===ref.version))throw new Error('VERSION_EXISTS');
 const ids=new Set<string>();for(const c of ref.criteria){if(!c.id||ids.has(c.id)||[c.mandatory,c.protected,c.allowNA,c.requiresEvidence].some(v=>typeof v!=='boolean')||(c.protected&&(!c.mandatory||c.allowNA)))throw new Error('INVALID_CRITERION');ids.add(c.id)}
 const snapshot=structuredClone(ref);for(const c of snapshot.criteria)Object.freeze(c);Object.freeze(snapshot.criteria);Object.freeze(snapshot);
 return Object.freeze({referenceId,tenantId:ref.tenantId,version:ref.version,publishedAt:now,publishedBy:actor,snapshot});
}
export function getPinnedReference(history:readonly PublishedReference[],scope:{referenceId:string;tenantId:string;version:string}):Reference{
 const matches=history.filter(h=>h.referenceId===scope.referenceId&&h.tenantId===scope.tenantId&&h.version===scope.version);
 if(matches.length!==1||matches[0].snapshot.tenantId!==scope.tenantId||matches[0].snapshot.version!==scope.version)throw new Error('INVALID_PIN');
 return structuredClone(matches[0].snapshot);
}
