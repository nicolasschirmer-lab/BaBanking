// Only consume claims after cryptographic OIDC verification by a trusted adapter.
export function createOidcClaimsPolicy({issuer,audience,allowedAcr,now=Date.now}){
 if(typeof issuer!=='string'||new URL(issuer).protocol!=='https:'||typeof audience!=='string'||!audience.trim()||!Array.isArray(allowedAcr)||!allowedAcr.length||allowedAcr.some(x=>typeof x!=='string'||!x.trim())||typeof now!=='function')throw Error('INVALID_OIDC_POLICY');
 const acr=new Set(allowedAcr);
 return function validateVerifiedClaims(claims,expectedNonce){
  const deny=()=>{throw Error('UNAUTHENTICATED');};
  if(!claims||claims.iss!==issuer||typeof claims.sub!=='string'||!claims.sub.trim()||claims.sub.length>256)return deny();
  const aud=typeof claims.aud==='string'?[claims.aud]:claims.aud;
  if(!Array.isArray(aud)||!aud.length||aud.some(x=>typeof x!=='string')||!aud.includes(audience)||(aud.length>1&&claims.azp!==audience)||(claims.azp!==undefined&&claims.azp!==audience))return deny();
  const time=Math.floor(now()/1000);
  if(!Number.isSafeInteger(claims.exp)||claims.exp<=time||!Number.isSafeInteger(claims.iat)||claims.iat>time||(claims.nbf!==undefined&&(!Number.isSafeInteger(claims.nbf)||claims.nbf>time)))return deny();
  if(typeof expectedNonce!=='string'||!expectedNonce||claims.nonce!==expectedNonce||!acr.has(claims.acr))return deny();
  return Object.freeze({issuer:claims.iss,subject:claims.sub});
 };
}
