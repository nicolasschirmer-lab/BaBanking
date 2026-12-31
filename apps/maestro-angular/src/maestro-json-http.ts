type Endpoint='anomalies'|'dashboard'|'recovery'|'context'|'login'|'logout';
type Auth='cookie'|'anonymous'|Readonly<{bearer:string}>;
interface RequestOptions {query?:URLSearchParams;assertion?:string;signal?:AbortSignal;errorForStatus?:(status:number)=>string}
const defaultError=(status:number)=>status===401||status===403?'FORBIDDEN':'UNAVAILABLE';
// The URL, method, credential policy and JSON decoding are owned by this single transport.
export async function maestroJsonRequest(endpoint:Endpoint,auth:Auth,options:RequestOptions={}):Promise<unknown>{
 const read=['anomalies','dashboard','recovery','context'].includes(endpoint);
 const login=endpoint==='login',logout=endpoint==='logout';
 const bearer=typeof auth==='object'&&auth!==null&&!Array.isArray(auth)&&Object.keys(auth).length===1&&Object.hasOwn(auth,'bearer')&&typeof auth.bearer==='string'&&!!auth.bearer.trim();
 const cookie=auth==='cookie';
 if(!read&&!login&&!logout)throw Error('INVALID_REQUEST');
 if(!(cookie||bearer||auth==='anonymous')||(auth==='anonymous'&&!login)||(bearer&&login))throw Error('INVALID_REQUEST');
 if((!read&&options.query!==undefined)||(!login&&options.assertion!==undefined)||(login&&(typeof options.assertion!=='string'||!options.assertion.trim()||options.assertion.length>16384)))throw Error('INVALID_REQUEST');
 const signal=options.signal;signal?.throwIfAborted();
 const query=options.query?.toString();
 const headers:Record<string,string>={};
 if(bearer)headers.Authorization='Bearer '+auth.bearer;
 if(login)headers['Content-Type']='application/json';
 const response=await fetch('/api/maestro/'+endpoint+(query?'?'+query:''),{
  method:read?'GET':'POST',credentials:cookie?'same-origin':'omit',cache:'no-store',redirect:'error',signal,
  ...(Object.keys(headers).length?{headers}:{}),
  ...(login?{body:JSON.stringify({assertion:options.assertion})}:{})
 });
 signal?.throwIfAborted();
 if(!response.ok)throw Error((options.errorForStatus??defaultError)(response.status));
 const value:unknown=await response.json();
 signal?.throwIfAborted();return value;
}
