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
