import test from 'node:test';
import assert from 'node:assert/strict';
import {createApi} from '../src/core/maestro-api.js';
const req={version:1,method:'GET',path:'/v1/dashboard',principal:{subjectId:'u',tenantId:'t'},projectId:'p',grant:{subjectId:'u',tenantId:'t',projectId:'p',level:'observer',actions:['read'],revoked:false,expiresAt:100,remainingBudgetCents:0}};
const setup=(loadDashboard=async()=>({runs:[],agents:[]}))=>createApi({loadDashboard,clock:()=>1});
test('authorized read returns versioned scoped dashboard',async()=>{const r=await setup().handle(req);assert.equal(r.status,200);assert.equal(r.body.data.tenantId,'t');assert.equal(r.body.data.qualificationRate,null);});
test('reject unauthorized requests before data access',async()=>{let calls=0;const api=setup(async()=>{calls++;return {runs:[],agents:[]};});assert.equal((await api.handle({...req,projectId:'other'})).status,403);assert.equal((await api.handle({...req,principal:null})).status,401);assert.equal(calls,0);});
test('reject unsupported routes, methods and versions',async()=>{const api=setup();for(const [patch,status] of [[{version:2},400],[{method:'POST'},405],[{path:'/v1/admin'},404]])assert.equal((await api.handle({...req,...patch})).status,status);});
test('sanitize loader errors and reject cross-tenant runs',async()=>{const api=setup(async()=>{throw Error('secret');});assert.deepEqual((await api.handle(req)).body,{version:1,error:'INTERNAL_ERROR'});assert.equal((await setup(async()=>({runs:[{tenantId:'other',projectId:'p',runId:'r',state:'qualified'}],agents:[]})).handle(req)).status,500);});
