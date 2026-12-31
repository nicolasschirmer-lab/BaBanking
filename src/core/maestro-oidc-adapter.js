// exchangeVerifiedCode must use a trusted OIDC library, verify signature and protocol claims.
export function createOidcAdapter({flows,validateVerifiedClaims,exchangeVerifiedCode,findUser,sessions}){
 if(typeof flows?.begin!=='function'||typeof flows?.consume!=='function'||typeof validateVerifiedClaims!=='function'||typeof exchangeVerifiedCode!=='function'||typeof findUser!=='function'||typeof sessions?.issue!=='function')throw Error('INVALID_OIDC_ADAPTER');
 return Object.freeze({
  begin(browserBinding){return flows.begin(browserBinding);},
  async complete({state,browserBinding,code}={}){
   if(typeof code!=='string'||!code.trim()||code.length>8192)throw Error('UNAUTHENTICATED');
   const {nonce,verifier}=flows.consume(state,browserBinding);
   const claims=await exchangeVerifiedCode({code,verifier,nonce});
   const identity=validateVerifiedClaims(claims,nonce);
   const user=await findUser(identity);
   if(!user||user.active!==true||user.issuer!==identity.issuer||user.subject!==identity.subject||typeof user.id!=='string'||!user.id.trim()||typeof user.tenantId!=='string'||!user.tenantId.trim())throw Error('UNAUTHENTICATED');
   return sessions.issue({id:user.id,tenantId:user.tenantId});
  }
 });
}
