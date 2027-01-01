import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createAnomalyAccess} from '../src/core/maestro-anomaly-access.js';
import {createAnomalyHttpHandler} from '../src/core/maestro-anomaly-http.js';
test('anomaly HTTP access requires explicit scoped grant and rejects foreign records',async()=>{
 const scope={tenantId:'t',projectId:'p'},principal={id:'u',tenantId:'t'};
 let grants=[],entries=[{...scope,id:'a'}];
 const readAnomalies=createAnomalyAccess({sessions:{authenticate:c=>c==='valid'?principal:null},findGrants:()=>grants,listAnomalies:s=>{assert.deepEqual(s,scope);return entries;}});
 const handle=createAnomalyHttpHandler({readAnomalies});
 const request=(credential='valid',project='p',method='GET')=>handle(new Request('https://example.test/api/maestro/anomalies?projectId='+project,{method,headers:{Authorization:'Bearer '+credential}}));
 assert.equal((await request('invalid')).status,401);
 assert.equal((await request()).status,403);
 grants=[{...scope,userId:'u',action:'dashboard:read'}];assert.equal((await request()).status,403);
 grants=[{...scope,userId:'u',action:'anomaly:read'}];const r=await request();assert.equal(r.status,200);assert.deepEqual(await r.json(),{...scope,entries});assert.equal(r.headers.get('cache-control'),'no-store');
 assert.equal((await request('valid','','GET')).status,400);
 assert.equal((await request('valid','p','POST')).status,405);
 entries=[{...scope,tenantId:'foreign'}];assert.equal((await request()).status,500);
 grants[0].revoked=true;assert.equal((await request()).status,403);
});

test('foreign tenant grant and forged query cannot expose anomalies or trigger writes',async()=>{let reads=0;const readAnomalies=createAnomalyAccess({sessions:{authenticate:()=>({id:'u',tenantId:'a'})},findGrants:()=>[{tenantId:'b',projectId:'shared',userId:'u',action:'anomaly:read'}],listAnomalies:()=>{reads++;return [{id:'foreign-secret'}];}});const handle=createAnomalyHttpHandler({readAnomalies});for(const method of ['GET','POST','PUT','PATCH','DELETE']){const r=await handle(new Request('https://example.test/api/maestro/anomalies?projectId=shared&tenantId=b',{method,headers:{Authorization:'Bearer valid'}}));assert.equal(r.status,method==='GET'?403:405);assert.equal((await r.text()).includes('foreign-secret'),false);}assert.equal(reads,0);});

test('denial audit emits only fixed metadata and audit failure preserves denial',async()=>{const events=[];const handle=createAnomalyHttpHandler({readAnomalies:async()=>{throw Error('FORBIDDEN');},onDenied:event=>{events.push(event);throw Error('audit unavailable');}});const url='https://example.test/api/maestro/anomalies?projectId=private-project';assert.equal((await handle(new Request(url))).status,401);assert.equal((await handle(new Request(url,{headers:{Authorization:'Bearer synthetic-secret'}}))).status,403);assert.deepEqual(events,[{operation:'anomaly:read',status:401,reason:'UNAUTHENTICATED'},{operation:'anomaly:read',status:403,reason:'FORBIDDEN'}]);});
