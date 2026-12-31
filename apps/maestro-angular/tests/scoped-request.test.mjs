import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ScopedRequest} from '../.test-build/scoped-request.js';
const scope={tenantId:'t',projectId:'p',credential:'token'};
test('current request accepted',()=>{const r=new ScopedRequest(),a=r.begin();assert.equal(r.accepts(a,scope,scope),true);});
test('new request cancels old and old completion cannot clear new',()=>{const r=new ScopedRequest(),a=r.begin(),b=r.begin();assert.equal(a.signal.aborted,true);assert.equal(r.accepts(a,scope,scope),false);assert.equal(r.finish(a),false);assert.equal(r.owns(b),true);});
for(const key of ['tenantId','projectId','credential'])test('changed '+key+' rejects response',()=>{const r=new ScopedRequest(),a=r.begin();assert.equal(r.accepts(a,scope,{...scope,[key]:'changed'}),false);});
test('cancel rejects late response',()=>{const r=new ScopedRequest(),a=r.begin();r.cancel();assert.equal(a.signal.aborted,true);assert.equal(r.accepts(a,scope,scope),false);assert.equal(r.finish(a),false);});
test('finish releases ownership',()=>{const r=new ScopedRequest(),a=r.begin();assert.equal(r.finish(a),true);assert.equal(r.owns(a),false);assert.equal(r.finish(a),false);});
test('externally aborted controller is not accepted',()=>{const r=new ScopedRequest(),a=r.begin();a.abort();assert.equal(r.accepts(a,scope,scope),false);});

test('new cookie session with same tenant and project rejects old response',()=>{
 const r=new ScopedRequest(),a=r.begin();
 const initial={...scope,credential:Object.freeze({mode:'cookie'})};
 assert.equal(r.accepts(a,initial,{...initial}),true);
 assert.equal(r.accepts(a,initial,{...initial,credential:Object.freeze({mode:'cookie'})}),false);
 assert.equal(r.accepts(a,initial,{...initial,credential:null}),false);
});
