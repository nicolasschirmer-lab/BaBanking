import {createDashboardGateway} from './maestro-dashboard-gateway.js';
export function createDashboardAccess({sessions,findGrants,listTaskScopes,orchestrator}){
 if(typeof sessions?.authenticate!=='function'||typeof findGrants!=='function')throw Error('INVALID_ACCESS');
 return createDashboardGateway({authenticate:token=>sessions.authenticate(token),listTaskScopes,orchestrator,authorize:async request=>{
  const grants=await findGrants({userId:request.principal.id,tenantId:request.tenantId,projectId:request.projectId});
  if(!Array.isArray(grants))return false;
  return grants.some(g=>g&&g.userId===request.principal.id&&g.tenantId===request.tenantId&&g.projectId===request.projectId&&g.revoked!==true&&g.action===request.action&&(request.action==='dashboard:read'||(request.action==='task:read'&&g.runId===request.runId&&g.key===request.key&&g.agent===request.agent)));
 }});
}
