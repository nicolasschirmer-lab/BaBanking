import {openUserStore} from './maestro-user-store.js';
import {openGrantStore} from './maestro-grant-store.js';
import {createSessionRegistry} from './maestro-session.js';
import {createIdentityService} from './maestro-identity.js';
import {createUserAdmin} from './maestro-user-admin.js';
import {createDashboardAccess} from './maestro-dashboard-access.js';
export function openSecurityRuntime({filename,authorizeAdmin,verifyIdentity,listTaskScopes,orchestrator,sessionOptions={}}){
 const users=openUserStore({filename,authorize:authorizeAdmin});
 let grants;
 try{
 grants=openGrantStore({filename,authorize:authorizeAdmin});
 const sessions=createSessionRegistry({...sessionOptions,isActive:users.isActive});
 const identity=createIdentityService({verifyIdentity,findUser:users.findUser,sessions});
 const admin=createUserAdmin({users,sessions});
 const readDashboard=createDashboardAccess({sessions,findGrants:grants.findGrants,listTaskScopes,orchestrator});
 return Object.freeze({login:identity.login,logout:sessions.revoke,registerUser:users.register,setUserActive:admin.setActive,grant:grants.grant,revokeGrant:grants.revoke,auditHistory:grants.history,readDashboard,close(){try{grants.close();}finally{users.close();}}});
 }catch(e){try{grants?.close();}finally{users.close();}throw e;}
}
