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
 let closed=false;
 const guard=fn=>(...args)=>{if(closed)throw Error('SECURITY_RUNTIME_CLOSED');return fn(...args);};
 return Object.freeze({login:guard(identity.login),logout:guard(sessions.revoke),registerUser:guard(users.register),setUserActive:guard(admin.setActive),grant:guard(grants.grant),revokeGrant:guard(grants.revoke),auditHistory:guard(grants.history),readDashboard:guard(readDashboard),close(){if(closed)return;closed=true;try{grants.close();}finally{users.close();}}});
 }catch(e){try{grants?.close();}finally{users.close();}throw e;}
}
