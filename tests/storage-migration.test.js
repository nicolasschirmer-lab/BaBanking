import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectLegacyStorage} from '../src/core/storage-migration.js';
const storage = values => ({length:Object.keys(values).length,key:i=>Object.keys(values)[i]??null,getItem:k=>values[k]??null,setItem(){throw Error('Unexpected write')},removeItem(){throw Error('Unexpected deletion')}});
const project={id:'p1',name:'ARCANA'};
test('valid legacy project and diagram, repeatable read-only inspection',()=>{
 const s=storage({'ba-v2':JSON.stringify({projects:[project]}),'ba-diagram-p1':JSON.stringify({nodes:[{id:'a',label:'A',x:1,y:2}],edges:[]})});
 const r=inspectLegacyStorage(s);assert.equal(r.ready,true);assert.equal(r.projectCount,1);assert.deepEqual(inspectLegacyStorage(s),r);
});
test('corrupt source blocks migration',()=>{const r=inspectLegacyStorage(storage({'ba-v2':'{'}));assert.equal(r.ready,false);assert.ok(r.issues.some(i=>i.code==='INVALID_JSON'));});
test('duplicates and cross-source conflicts block migration',()=>{const r=inspectLegacyStorage(storage({'ba-v2':JSON.stringify({projects:[project,project]}),'ba-banking-assistant-v1':JSON.stringify({projects:[project]})}));assert.equal(r.ready,false);for(const code of ['DUPLICATE_PROJECT','PROJECT_CONFLICT'])assert.ok(r.issues.some(i=>i.code===code));});
test('orphan diagrams and edges block migration',()=>{const r=inspectLegacyStorage(storage({'ba-v2':JSON.stringify({projects:[project]}),'ba-diagram-other':JSON.stringify({nodes:[],edges:[{a:'x',b:'y'}]})}));assert.equal(r.ready,false);for(const code of ['ORPHAN_DIAGRAM','INVALID_EDGE'])assert.ok(r.issues.some(i=>i.code===code));});
test('empty scope cannot qualify',()=>assert.equal(inspectLegacyStorage(storage({})).ready,false));
