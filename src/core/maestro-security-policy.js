export const validSecurityIdentifier=x=>typeof x==='string'&&x.trim().length>0&&x.length<=256;

export function hasScopedGrant(grants,{userId,tenantId,projectId,action}){
 return Array.isArray(grants)&&grants.some(g=>g?.userId===userId&&g.tenantId===tenantId&&g.projectId===projectId&&g.action===action&&g.revoked!==true);
}
