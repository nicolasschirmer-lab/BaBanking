import test from 'node:test';
import assert from 'node:assert/strict';
import {ProjectStore} from '../src/projects/project-store.ts';
import {emptyMetadata} from '../src/projects/project-metadata.ts';
function fixture(){const original={active:'p1',projects:[{id:'p1',name:'Historique',docs:{Besoins:'Texte'},custom:{x:1}},{id:'p2',name:'Autre',docs:{}}],legacy:42};const data=new Map([['ba-v2',JSON.stringify(original)],['ba-diagram-p1','diagramme']]);const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};return {original,data,store:new ProjectStore(storage)};}
test('archive preserves documents and unknown fields and clears active',()=>{const {store,original,data}=fixture();const s=store.setArchived('p1',true);assert.equal(s.active,null);assert.deepEqual(s.projects[0],{...original.projects[0],archived:true});assert.deepEqual(s.projects[1],original.projects[1]);assert.equal(s.legacy,42);assert.equal(data.get('ba-diagram-p1'),'diagramme');});
test('restore permits selection without changing identity',()=>{const {store}=fixture();store.setArchived('p1',true);store.setArchived('p1',false);assert.equal(store.select('p1').active,'p1');assert.equal(store.read().projects[0].docs.Besoins,'Texte');});
test('archived project cannot be selected or edited',()=>{const {store,data}=fixture();store.setArchived('p1',true);const before=data.get('ba-v2');assert.throws(()=>store.select('p1'));assert.throws(()=>store.updateMetadata('p1',emptyMetadata()));assert.throws(()=>store.saveDocument('p1','Besoins','new'));assert.equal(data.get('ba-v2'),before);});
test('unknown project rejected without write',()=>{const {store,data}=fixture();const before=data.get('ba-v2');assert.throws(()=>store.setArchived('missing',true));assert.equal(data.get('ba-v2'),before);});
test('archiving another project preserves active selection',()=>{const {store}=fixture();assert.equal(store.setArchived('p2',true).active,'p1');});
test('archive is idempotent',()=>{const {store}=fixture();assert.deepEqual(store.setArchived('p1',true),store.setArchived('p1',true));});
test('invalid archive flag rejected',()=>{const {store}=fixture();assert.throws(()=>store.setArchived('p1','true'));});
