import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {createAtlasApi} from '../src/core/maestro-atlas.js';
import {listenAtlasOverview} from '../src/core/maestro-atlas-http.js';
import {defaultRegistry} from '../src/core/maestro-registry.js';
import {buildDashboard} from '../src/core/maestro-dashboard.js';
const token=randomBytes(32).toString('hex'),subjectId='central-test';
const principal={subjectId,central:true,mfaVerified:true};
const scope={tenantId:'tenant-a',projectId:'alpha'};
const grant={...scope,subjectId,permission:'atlas:technical',revoked:false,expiresAt:Date.now()+60000};
async function setup(t,{auth=async k=>k===token?principal:null,grants=async()=>[grant],load}={}){
 const api=createAtlasApi({loadGrants:grants,loadTechnical:load??(async s=>({...s,collectedAt:Date.now(),dashboard:buildDashboard({...s,agents:defaultRegistry().list(),runs:[]})})),loadBudget:async()=>{throw Error('unexpected');},loadLicenses:async()=>{throw Error('unexpected');}});
 const service=await listenAtlasOverview({api,authenticate:auth});
 t.after(()=>service.close());
 return (suffix='/v1/atlas/overview',options={})=>fetch(service.origin+suffix,{headers:{Authorization:'Bearer '+token},...options});
}
test('real core, read-only HTTP, authorized technical scope, no commercial data',async t=>{
 const call=await setup(t),r=await call();assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'no-store');
 const v=await r.json();assert.equal(v.data.projects[0].projectId,'alpha');assert.equal(v.data.tenants[0].budget.state,'not_authorized');
 assert.equal(v.data.tenants[0].licenses.state,'not_authorized');
});
test('missing bearer and forged identity headers fail',async t=>{
 const call=await setup(t);const r=await call(undefined,{headers:{'X-Subject':'central-test','X-MFA':'true'}});assert.equal(r.status,401);
});
test('tenant session without central MFA rejected',async t=>{
 const call=await setup(t,{auth:async()=>({...principal,mfaVerified:false})});assert.equal((await call()).status,403);
});
test('unknown paths, query and mutations denied',async t=>{
 const call=await setup(t);assert.equal((await call('/v1/atlas/overview?tenantId=tenant-b')).status,404);
 assert.equal((await call(undefined,{method:'POST'})).status,405);assert.equal((await call('/api/maestro/supervision/start',{method:'POST'})).status,404);
});
test('session revoked during read fails closed',async t=>{
 let n=0;const call=await setup(t,{auth:async()=>++n===1?principal:null});const r=await call();assert.equal(r.status,403);assert.deepEqual(await r.json(),{version:1,error:'AUTHORIZATION_CHANGED'});
});
test('grant revoked during read fails closed',async t=>{
 let n=0;const call=await setup(t,{grants:async()=>++n===1?[grant]:[]});const r=await call();assert.equal(r.status,403);
});
test('provider rejects unknown scope without fabricating zero counters',async t=>{
 const call=await setup(t,{load:async s=>({...s,projectId:'other'})});const v=await (await call()).json();
 assert.equal(v.data.projects[0].state,'unavailable');assert.equal(v.data.projects[0].runs,null);
});
test('authenticator error gives generic response, mandatory callback',async t=>{
 const call=await setup(t,{auth:async()=>{throw Error('secret');}});const r=await call();assert.equal(r.status,500);assert.deepEqual(await r.json(),{version:1,error:'INTERNAL_ERROR'});
 await assert.rejects(listenAtlasOverview({api:{handle:()=>{}}}),/INVALID_ATLAS_HTTP_CONFIG/);
});
