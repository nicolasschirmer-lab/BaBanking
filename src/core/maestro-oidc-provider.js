// openid-client v6 API; library is injected for isolation and testing.
export async function createOidcProvider({oidc,issuer,clientId,clientSecret,redirectUri}){
 if(typeof oidc?.discovery!=='function'||typeof oidc?.buildAuthorizationUrl!=='function'||typeof oidc?.authorizationCodeGrant!=='function'||typeof clientId!=='string'||!clientId.trim()||typeof clientSecret!=='string'||!clientSecret)throw Error('INVALID_OIDC_PROVIDER');
 const issuerUrl=new URL(issuer),callback=new URL(redirectUri);
 if(issuerUrl.protocol!=='https:'||callback.protocol!=='https:'||issuerUrl.username||issuerUrl.password||issuerUrl.search||issuerUrl.hash||callback.username||callback.password||callback.search||callback.hash)throw Error('INVALID_OIDC_PROVIDER');
 const config=await oidc.discovery(issuerUrl,clientId,clientSecret);
 return Object.freeze({
  authorizationUrl({state,nonce,challenge}){
   if(![state,nonce,challenge].every(x=>typeof x==='string'&&/^[A-Za-z0-9_-]{43}$/.test(x)))throw Error('INVALID_FLOW');
   return oidc.buildAuthorizationUrl(config,{redirect_uri:callback.href,scope:'openid',response_type:'code',state,nonce,code_challenge:challenge,code_challenge_method:'S256'}).href;
  },
  async exchangeVerifiedCode({code,verifier,nonce}){
   if(typeof code!=='string'||!code||code.length>8192||![verifier,nonce].every(x=>typeof x==='string'&&/^[A-Za-z0-9_-]{43}$/.test(x)))throw Error('UNAUTHENTICATED');
   const url=new URL(callback.href);url.searchParams.set('code',code);
   const tokens=await oidc.authorizationCodeGrant(config,url,{pkceCodeVerifier:verifier,expectedNonce:nonce,idTokenExpected:true});
   const claims=tokens.claims();
   if(!claims)throw Error('UNAUTHENTICATED');
   return claims;
  }
 });
}
