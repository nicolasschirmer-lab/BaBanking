import '@angular/compiler';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ScopedReadState} from '../.test-build/scoped-read-state.js';
const deferred=()=>{let resolve,reject;const promise=new Promise((r,j)=>{resolve=r;reject=j;});return {promise,resolve,reject};};
const connected={tenantId:'t',projectId:'p',credential:'token'};
test('disconnected scope never starts a read',async()=>{
 const state=new ScopedReadState(()=>({...connected,credential:null}),'tasks');
 await state.read(async()=>assert.fail('unexpected read'));
 assert.equal(state.busy(),false);assert.equal(state.data(),null);assert.match(state.message(),/Connectez-vous/);
});
for(const module of ['tasks','anomalies','recovery'])test(module+' preserves loading and success lifecycle',async()=>{
 const state=new ScopedReadState(()=>connected,module);const wait=deferred();
 const pending=state.read(()=>wait.promise);
 assert.equal(state.busy(),true);assert.equal(state.data(),null);
 wait.resolve('value');await pending;
 assert.equal(state.busy(),false);assert.equal(state.data(),'value');assert.notEqual(state.message(),'');
 state.reset();assert.equal(state.data(),null);
});
test('new read aborts previous one and its completion cannot clear the new loading state',async()=>{
 const state=new ScopedReadState(()=>connected,'tasks'),first=deferred(),second=deferred();let signal;
 const old=state.read((_,s)=>{signal=s;return first.promise;});
 const current=state.read(()=>second.promise);
 assert.equal(signal.aborted,true);first.resolve('old');await old;
 assert.equal(state.busy(),true);assert.equal(state.data(),null);
 second.resolve('new');await current;assert.equal(state.data(),'new');assert.equal(state.busy(),false);
});
test('scope change rejects successful late response even before reset',async()=>{
 let scope={...connected};const state=new ScopedReadState(()=>scope,'tasks'),wait=deferred();
 const pending=state.read(()=>wait.promise);scope={...scope,projectId:'other'};
 wait.resolve('foreign');await pending;assert.equal(state.data(),null);assert.equal(state.busy(),false);
});
test('same-project cookie rotation rejects late error',async()=>{
 let scope={...connected,credential:{mode:'cookie'}};
 const state=new ScopedReadState(()=>scope,'anomalies'),wait=deferred();
 const pending=state.read(()=>wait.promise);scope={...scope,credential:{mode:'cookie'}};
 wait.reject(Error('FORBIDDEN'));await pending;
 assert.doesNotMatch(state.message(),/Accès refusé/);assert.equal(state.data(),null);
});
test('reset cancels pending read and restores disconnected message',async()=>{
 let scope={...connected};const state=new ScopedReadState(()=>scope,'tasks'),wait=deferred();let signal;
 const pending=state.read((_,s)=>{signal=s;return wait.promise;});
 scope={...scope,credential:null};state.reset();assert.equal(signal.aborted,true);
 wait.resolve('secret');await pending;assert.equal(state.data(),null);assert.match(state.message(),/Connectez-vous/);
});
test('current request error retains existing message policy',async()=>{
 const state=new ScopedReadState(()=>connected,'anomalies');
 await state.read(async()=>{throw Error('FORBIDDEN');});
 assert.equal(state.message(),'Accès refusé. Vérifiez vos droits.');assert.equal(state.busy(),false);
});
test('recovery custom message and input validation remain supported',async()=>{
 const state=new ScopedReadState(()=>connected,'recovery');
 await state.read(async()=> 'TERMINAL',()=> 'Traitement terminé.');
 assert.equal(state.message(),'Traitement terminé.');
 state.validationError('Renseignez un identifiant.');
 assert.equal(state.message(),'Renseignez un identifiant.');assert.equal(state.data(),null);
});
