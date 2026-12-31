export function createSupervisionAccess({runtime,scope,sessions,findGrants}){
 const s=Object.freeze({tenantId:scope.tenantId,projectId:scope.projectId});
 async function guard({credential,projectId},action){
 const principal=await sessions.authenticate(credential);
 if(!principal)throw Error('UNAUTHENTICATED');
 if(principal.tenantId!==s.tenantId||projectId!==s.projectId)throw Error('FORBIDDEN');
 const grants=await findGrants({...s,userId:principal.id});
 if(!Array.isArray(grants)||!grants.some(g=>g.userId===principal.id&&g.tenantId===s.tenantId&&g.projectId===s.projectId&&g.action===action&&g.revoked!==true))throw Error('FORBIDDEN');
 return principal;
 }
 return Object.freeze({
 async read(request){await guard(request,'supervision:read');return {...s,status:runtime.status(),history:runtime.history({limit:100}),...(typeof runtime.agentSummary==='function'?{agents:runtime.agentSummary()}:{}),...(typeof runtime.telemetrySummary==='function'?{telemetry:runtime.telemetrySummary()}:{})};},
 async control(request){if(!['start','stop'].includes(request.command))throw Error('INVALID_COMMAND');await guard(request,'supervision:control');const changed=runtime[request.command]();return {...s,changed,status:runtime.status()};}
 });
}
