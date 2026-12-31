import {hasScopedGrant} from './maestro-security-policy.js';
const valid=x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(x);
const rights=Object.freeze({read:'fallback:read',plan:'fallback:plan',dispatch:'fallback:execute','circuit-dispatch':'fallback:execute',reconcile:'fallback:reconcile',inspect:'fallback:reconcile',finalize:'fallback:reconcile'});
export function createFallbackAccess({sessions,findGrants,credential}){
 if(typeof sessions?.authenticate!=='function'||typeof findGrants!=='function')throw Error('INVALID_ACCESS');
 return async function authorize(scope,action,target){
  if(!Object.hasOwn(rights,action)||![scope?.tenantId,scope?.projectId,scope?.runId].every(valid))return false;
  if(target&&typeof target==='object'&&(target.tenantId!==scope.tenantId||target.projectId!==scope.projectId||!valid(target.runId)))return false;
  const principal=await sessions.authenticate(credential);
  if(!principal||!valid(principal.id)||principal.tenantId!==scope.tenantId)return false;
  const query={userId:principal.id,tenantId:scope.tenantId,projectId:scope.projectId};
  const grants=await findGrants(query);
  if(!hasScopedGrant(grants,{...query,action:rights[action]}))return false;
  const current=await sessions.authenticate(credential);
  return !!current&&current.id===principal.id&&current.tenantId===principal.tenantId;
 };
}
