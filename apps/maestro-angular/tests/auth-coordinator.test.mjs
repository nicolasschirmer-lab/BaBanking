import '@angular/compiler';
import {createEnvironmentInjector,runInInjectionContext} from '@angular/core';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {AuthCoordinatorService} from '../.test-build/auth-coordinator.service.js';
import {AuthApiService} from '../.test-build/auth-api.service.js';
import {SessionService} from '../.test-build/session.service.js';
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};
const scope=async()=>({tenantId:'t',projectId:'p'});
function setup(t,api){
 const sessions=new SessionService();
 const injector=createEnvironmentInjector([{provide:AuthApiService,useValue:api},{provide:SessionService,useValue:sessions}],null);
 const coordinator=runInInjectionContext(injector,()=>new AuthCoordinatorService());
 t.after(()=>{sessions.clear();injector.destroy();});
 return {sessions,coordinator};
}
test('logout invalidates login even while old session revocation is pending',async t=>{
 const wait=deferred();let logins=0;
 const {sessions,coordinator}=setup(t,{logout:()=>wait.promise,login:async()=>{logins++;}});
 sessions.acceptAuthenticatedSession({tenantId:'t',projectId:'p',credential:'old',expiresAt:Date.now()+10000});
 const pending=coordinator.login('assertion',scope);
 const rejected=assert.rejects(pending,/ABORTED/);
 await coordinator.logout();wait.resolve();await rejected;
 assert.equal(logins,0);assert.equal(sessions.session(),null);
});
test('late scope response cannot restore session after logout',async t=>{
 const wait=deferred(),entered=deferred();const revoked=[];
 const {sessions,coordinator}=setup(t,{login:async()=>({token:'new',expiresAt:Date.now()+10000}),logout:async token=>{revoked.push(token);}});
 const pending=coordinator.login('assertion',async()=>{entered.resolve();return wait.promise;});
 const rejected=assert.rejects(pending);
 await entered.promise;await coordinator.logout();wait.resolve(await scope());await rejected;
 assert.equal(sessions.session(),null);assert.deepEqual(revoked,['new']);
});
