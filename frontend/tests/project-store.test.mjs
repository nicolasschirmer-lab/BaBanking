import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ProjectStore} from '../src/projects/project-store.ts';
function fixture(raw=null){let data=raw;return {getItem:()=>data,setItem:(_,v)=>{data=v},raw:()=>data};}
const legacy={projects:[{id:'old',name:'Crédit',docs:{Besoins:'ancien',Recette:'test'},extra:42}],active:'old',extra:'keep'};
test('empty storage',()=>assert.deepEqual(new ProjectStore(fixture()).read(),{projects:[],active:null}));
test('legacy preservation',()=>assert.deepEqual(new ProjectStore(fixture(JSON.stringify(legacy))).read(),legacy));
test('create preserves old projects',()=>{const s=new ProjectStore(fixture(JSON.stringify(legacy))).create(' Nouveau ');assert.deepEqual(s.projects[0],legacy.projects[0]);assert.equal(s.projects[1].name,'Nouveau');assert.equal(s.extra,'keep');});
test('blank name rejected',()=>assert.throws(()=>new ProjectStore(fixture()).create('  ')));
test('corrupt data never overwritten',()=>{const f=fixture('{bad');assert.throws(()=>new ProjectStore(f).create('X'));assert.equal(f.raw(),'{bad');});
test('unknown project rejected',()=>assert.throws(()=>new ProjectStore(fixture()).select('unknown')));
test('document preserves other fields',()=>{const s=new ProjectStore(fixture(JSON.stringify(legacy))).saveDocument('old','Besoins','nouveau');assert.equal(s.projects[0].docs.Recette,'test');assert.equal(s.projects[0].docs.Besoins,'nouveau');assert.equal(s.projects[0].extra,42);});
test('stale active project rejected',()=>assert.throws(()=>new ProjectStore(fixture(JSON.stringify(legacy))).saveDocument('other','Besoins','X')));
test('write failure propagated',()=>{const f=fixture();f.setItem=()=>{throw new Error('quota');};assert.throws(()=>new ProjectStore(f).create('X'),/quota/);});
test('duplicate ids rejected',()=>assert.throws(()=>new ProjectStore(fixture(JSON.stringify({...legacy,projects:[legacy.projects[0],legacy.projects[0]]}))).read()));
