export function createUserAdmin({users,sessions}){
 if(typeof users?.setActive!=='function'||typeof sessions?.revokePrincipal!=='function')throw Error('INVALID_ADMIN_CONFIG');
 return Object.freeze({setActive(actor,identity,active){
 const user=users.setActive(actor,identity,active);
 if(!user.active)sessions.revokePrincipal({id:user.id,tenantId:user.tenantId});
 return user;
 }});
}
