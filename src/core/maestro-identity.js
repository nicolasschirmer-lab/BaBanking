import {validSecurityIdentifier as valid} from './maestro-security-policy.js';
export function createIdentityService({verifyIdentity,findUser,sessions}){
 if(typeof verifyIdentity!=='function'||typeof findUser!=='function'||typeof sessions?.issue!=='function')throw Error('INVALID_IDENTITY_CONFIG');
 return Object.freeze({async login(assertion){
 if(typeof assertion!=='string'||!assertion.trim()||assertion.length>16384)throw Error('UNAUTHENTICATED');
 const verified=await verifyIdentity(assertion);
 if(!verified||!valid(verified.issuer)||!valid(verified.subject))throw Error('UNAUTHENTICATED');
 const identity=Object.freeze({issuer:verified.issuer,subject:verified.subject});
 const user=await findUser({...identity});
 if(!user||user.active!==true||user.issuer!==identity.issuer||user.subject!==identity.subject||!valid(user.id)||!valid(user.tenantId))throw Error('UNAUTHENTICATED');
 return sessions.issue({id:user.id,tenantId:user.tenantId});
 }});
}
