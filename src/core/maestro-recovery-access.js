import {validSecurityIdentifier as valid,hasScopedGrant} from './maestro-security-policy.js';
// Recovery status is read-only anomaly metadata; reuse the anomaly:read grant.
export function createRecoveryAccess({sessions,findGrants}={}){
 if(typeof sessions?.authenticate!=='function'||typeof findGrants!=='function')throw Error('INVALID_ACCESS');
 return async function resolveRecoveryScope({credential,projectId,runId}={}){
 const principal=await sessions.authenticate(credential);
 if(!principal||!valid(principal.id)||!valid(principal.tenantId))throw Error('UNAUTHENTICATED');
 if(!valid(projectId)||!valid(runId))throw Error('FORBIDDEN');
 const scope={tenantId:principal.tenantId,projectId,userId:principal.id};
 const grants=await findGrants(scope);
 if(!hasScopedGrant(grants,{...scope,action:'anomaly:read'}))throw Error('FORBIDDEN');
 const current=await sessions.authenticate(credential);
 if(!current||current.id!==principal.id||current.tenantId!==scope.tenantId)throw Error('UNAUTHENTICATED');
 return {tenantId:scope.tenantId,projectId,runId};
 };
}
