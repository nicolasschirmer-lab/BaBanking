import {hasScopedGrant} from './maestro-security-policy.js';
export function createSupervisionAccess({runtime,scope,sessions,findGrants,securityAuditHealth}){
 const s=Object.freeze({tenantId:scope.tenantId,projectId:scope.projectId});
 async function guard({credential,projectId},action){
 const principal=await sessions.authenticate(credential);
 if(!principal)throw Error('UNAUTHENTICATED');
 if(principal.tenantId!==s.tenantId||projectId!==s.projectId)throw Error('FORBIDDEN');
 const grants=await findGrants({...s,userId:principal.id});
 if(!hasScopedGrant(grants,{...s,userId:principal.id,action}))throw Error('FORBIDDEN');
 return principal;
 }
 return Object.freeze({
 async read(request){await guard(request,'supervision:read');return {...s,status:runtime.status(),history:runtime.history({limit:100}),...(typeof securityAuditHealth==='function'?{securityAuditAvailable:securityAuditHealth().available}:{}),...(typeof runtime.agentSummary==='function'?{agents:runtime.agentSummary()}:{}),...(typeof runtime.telemetrySummary==='function'?{telemetry:runtime.telemetrySummary()}:{})};},
 async control(request){if(!['start','stop'].includes(request.command))throw Error('INVALID_COMMAND');await guard(request,'supervision:control');const changed=runtime[request.command]();return {...s,changed,status:runtime.status()};}
 });
}
