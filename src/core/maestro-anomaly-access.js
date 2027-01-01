import {validSecurityIdentifier as valid,hasScopedGrant} from './maestro-security-policy.js';
export function createAnomalyAccess({sessions,findGrants,listAnomalies}){
 if([sessions?.authenticate,findGrants,listAnomalies].some(f=>typeof f!=='function'))throw Error('INVALID_ACCESS');
 return async function readAnomalies({credential,projectId}={}){
 const principal=await sessions.authenticate(credential);
 if(!principal||!valid(principal.id)||!valid(principal.tenantId))throw Error('UNAUTHENTICATED');
 if(!valid(projectId))throw Error('INVALID_PROJECT');
 const scope={tenantId:principal.tenantId,projectId};
 const grants=await findGrants({...scope,userId:principal.id});
 if(!hasScopedGrant(grants,{...scope,userId:principal.id,action:'anomaly:read'}))throw Error('FORBIDDEN');
 const entries=await listAnomalies(scope);
 if(!Array.isArray(entries)||entries.length>1000||entries.some(e=>e?.tenantId!==scope.tenantId||e.projectId!==projectId))throw Error('INVALID_ANOMALY_SCOPE');
 const current=await sessions.authenticate(credential);
 if(!current||current.id!==principal.id||current.tenantId!==scope.tenantId)throw Error('UNAUTHENTICATED');
 const currentGrants=await findGrants({...scope,userId:principal.id});
 if(!hasScopedGrant(currentGrants,{...scope,userId:principal.id,action:'anomaly:read'}))throw Error('FORBIDDEN');
 return {...scope,entries};
 };
}
