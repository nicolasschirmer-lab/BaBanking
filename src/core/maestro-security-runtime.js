import {validSecurityIdentifier,hasScopedGrant} from './maestro-security-policy.js';
import {createFallbackAccess} from './maestro-fallback-access.js';
import {createRecoveryAccess} from './maestro-recovery-access.js';
import {createSupervisionAccess} from './maestro-supervision-access.js';
import {openUserStore} from './maestro-user-store.js';
import {openGrantStore} from './maestro-grant-store.js';
import {createSessionRegistry} from './maestro-session.js';
import {createIdentityService} from './maestro-identity.js';
import {createUserAdmin} from './maestro-user-admin.js';
import {createDashboardAccess} from './maestro-dashboard-access.js';
import {createAnomalyAccess} from './maestro-anomaly-access.js';
export function openSecurityRuntime({filename,authorizeAdmin,verifyIdentity,listTaskScopes,orchestrator,listAnomalies,supervision,recoveryCircuit,sessionOptions={}}){
 const users=openUserStore({filename,authorize:authorizeAdmin});
 let grants;
 try{
 grants=openGrantStore({filename,authorize:authorizeAdmin,isPrincipalActive:users.isActive});
 const sessions=createSessionRegistry({...sessionOptions,isActive:users.isActive});
 const identity=createIdentityService({verifyIdentity,findUser:users.findUser,sessions});
 const admin=createUserAdmin({users,sessions});
 const readDashboard=createDashboardAccess({sessions,findGrants:grants.findGrants,listTaskScopes,orchestrator});
 const readAnomalies=listAnomalies?createAnomalyAccess({sessions,findGrants:grants.findGrants,listAnomalies}):null;
 const resolveRecoveryScope=recoveryCircuit?createRecoveryAccess({sessions,findGrants:grants.findGrants}):null;
 if(recoveryCircuit&&typeof recoveryCircuit.recoveryStatus!=='function')throw Error('INVALID_RECOVERY_CIRCUIT');
 const supervisor=supervision?createSupervisionAccess({...supervision,sessions,findGrants:grants.findGrants}):null;
 const resolveProjectContext=({credential,projectId}={})=>{
  const principal=sessions.authenticate(credential);
  if(!principal)throw Error('UNAUTHENTICATED');
  if(!validSecurityIdentifier(projectId))throw Error('INVALID_PROJECT');
  const scope={userId:principal.id,tenantId:principal.tenantId,projectId,action:'dashboard:read'};
  if(!hasScopedGrant(grants.findGrants(scope),scope))throw Error('FORBIDDEN');
  const current=sessions.authenticate(credential);
  if(!current||current.id!==scope.userId||current.tenantId!==scope.tenantId)throw Error('UNAUTHENTICATED');
  if(!hasScopedGrant(grants.findGrants(scope),scope))throw Error('FORBIDDEN');
  return {tenantId:scope.tenantId,projectId};
 };
 let closed=false;
 const guard=fn=>(...args)=>{if(closed)throw Error('SECURITY_RUNTIME_CLOSED');return fn(...args);};
 const authorizeFallback=async ({credential,scope,action,target})=>createFallbackAccess({sessions,findGrants:grants.findGrants,credential})(scope,action,target);
 const resolveFallbackScope=async ({credential,projectId,runId,action})=>{const principal=await sessions.authenticate(credential);if(!principal)throw Error('UNAUTHENTICATED');const scope={tenantId:principal.tenantId,projectId,runId};if(!['plan','reconcile'].includes(action)||!await authorizeFallback({credential,scope,action}))throw Error('FORBIDDEN');return scope;};
 return Object.freeze({resolveProjectContext:guard(resolveProjectContext),resolveFallbackScope:guard(resolveFallbackScope),authorizeFallback:guard(authorizeFallback),login:guard(identity.login),logout:guard(sessions.revoke),registerUser:guard(users.register),setUserActive:guard(admin.setActive),grant:guard(grants.grant),revokeGrant:guard(grants.revoke),delegateGrant:guard(grants.delegate),revokeDelegation:guard(grants.revokeDelegation),delegationHistory:guard(grants.delegationHistory),auditHistory:guard(grants.history),readDashboard:guard(readDashboard),...(readAnomalies?{readAnomalies:guard(readAnomalies)}:{}),...(resolveRecoveryScope?{resolveRecoveryScope:guard(resolveRecoveryScope),readRecovery:guard(scope=>recoveryCircuit.recoveryStatus(scope))}:{}),...(supervisor?{readSupervision:guard(supervisor.read),controlSupervision:guard(supervisor.control)}:{}),close(){if(closed)return;closed=true;try{grants.close();}finally{users.close();}}});
 }catch(e){try{grants?.close();}finally{users.close();}throw e;}
}
