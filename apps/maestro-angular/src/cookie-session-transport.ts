// Opt-in transport; existing bearer clients remain unchanged.
export async function cookieSessionRequest(endpoint:'login'|'logout',assertion?:string,signal?:AbortSignal):Promise<{expiresAt:number}|{ok:true}>{
 if(endpoint!=='login'&&endpoint!=='logout')throw Error('INVALID_REQUEST');
 if(endpoint==='login'&&(typeof assertion!=='string'||!assertion.trim()||assertion.length>16384))throw Error('INVALID_REQUEST');
 signal?.throwIfAborted();
 const response=await fetch('/api/maestro/'+endpoint,{method:'POST',credentials:'same-origin',cache:'no-store',redirect:'error',signal,...(endpoint==='login'?{headers:{'Content-Type':'application/json'},body:JSON.stringify({assertion})}:{})});
 signal?.throwIfAborted();
 if(response.status===401||response.status===403)throw Error('FORBIDDEN');
 if(!response.ok)throw Error('UNAVAILABLE');
 const body:unknown=await response.json();
 signal?.throwIfAborted();
 if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).length!==1||'token' in body)throw Error('INVALID_RESPONSE');
 if(endpoint==='logout'&&Object.hasOwn(body,'ok')&&'ok' in body&&body.ok===true)return {ok:true};
 if(endpoint==='login'&&Object.hasOwn(body,'expiresAt')&&'expiresAt' in body&&typeof body.expiresAt==='number'&&Number.isSafeInteger(body.expiresAt)&&body.expiresAt>Date.now()&&body.expiresAt<=Date.now()+3600000)return {expiresAt:body.expiresAt};
 throw Error('INVALID_RESPONSE');
}
