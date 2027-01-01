import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDashboardHttpHandler} from '../src/core/maestro-dashboard-http.js';
const url='https://example.test/api/maestro/dashboard';
const request=(suffix='?projectId=p',options={})=>new Request(url+suffix,{headers:{Authorization:'Bearer fixture'},...options});
test('HTTP dashboard returns scoped JSON without caching',async()=>{
 const handle=createDashboardHttpHandler({readDashboard:async args=>{assert.deepEqual(args,{credential:'fixture',projectId:'p'});return {totalTasks:0};}});
 const r=await handle(request());assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'no-store');assert.deepEqual(await r.json(),{totalTasks:0});
});
test('HTTP dashboard rejects invalid routes methods credentials and project parameters',async()=>{
 const handle=createDashboardHttpHandler({readDashboard:async()=>assert.fail('unexpected read')});
 for(const [req,status] of [[request('/other'),404],[request('?projectId=p',{method:'POST'}),405],[request('?projectId=p',{headers:{}}),401],[request(''),400],[request('?projectId=p&projectId=q'),400],[request('?projectId=%20'),400]])assert.equal((await handle(req)).status,status);
});
test('HTTP dashboard maps expected errors and hides internal secrets',async()=>{
 for(const [code,status] of [['UNAUTHENTICATED',401],['FORBIDDEN',403],['INVALID_PROJECT',400],['secret database path',500]]){
 const handle=createDashboardHttpHandler({readDashboard:async()=>{throw Error(code);}});
 const r=await handle(request());assert.equal(r.status,status);assert.deepEqual(await r.json(),{error:status===500?'DASHBOARD_UNAVAILABLE':code});
 }
});
