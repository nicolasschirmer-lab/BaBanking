import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {SOURCES,selectSources} from './sources.mjs';
import {emptyState,collectSource,loadState,saveState,validateState,summarize,withLock,MAX_BYTES} from './watch.mjs';
const source=SOURCES[0], d1='2026-12-29T08:00:00.000Z',d2='2026-12-30T08:00:00.000Z',d3='2026-12-31T08:00:00.000Z';
const reply=(body,status=200,headers={})=>new Response(body,{status,headers:{'content-type':'text/html',...headers}});
const collect=(state,body,when=d1,headers={})=>collectSource(state,source,{fetchImpl:async()=>reply(body,200,headers),now:()=>when});
const baseline=async()=>{const state=emptyState();await collect(state,'<html>A</html>',d1,{etag:'"a"'});return state;};

test('catalogue des six sources, sélection sans duplication',()=>{
  assert.equal(SOURCES.length,6);assert.equal(selectSources([source.id])[0],source);
  assert.throws(()=>selectSources(['UNKNOWN']),/inconnue/);assert.throws(()=>selectSources([source.id,source.id]),/plusieurs/);
});
test('première collecte : preuve brute, pas de changement réglementaire',async()=>{
  const state=emptyState(),e=await collect(state,'<html>A</html>');
  assert.equal(e.type,'BASELINE');assert.equal(e.candidate,null);assert.equal(state.snapshots[e.digest].bodyBase64,Buffer.from('<html>A</html>').toString('base64'));validateState(state);
});
test('modification : candidat avec impacts et deux empreintes, jamais activation',async()=>{
  const state=await baseline(),e=await collect(state,'<html>B</html>',d2);
  assert.equal(e.type,'CHANGED');assert.notEqual(e.digest,e.previousDigest);assert.equal(e.candidate.status,'REVIEW_REQUIRED');assert.equal(e.candidate.activatesRule,false);assert.equal(e.candidate.effectiveOn,null);assert.ok(e.candidate.applications.includes('Credit Expert'));validateState(state);
});
test('identique : dédoublonnage des preuves et absence de candidat',async()=>{
  const state=await baseline(),e=await collect(state,'<html>A</html>',d2);assert.equal(e.type,'UNCHANGED');assert.equal(e.candidate,null);assert.equal(Object.keys(state.snapshots).length,1);validateState(state);
});
test('retour à une version ancienne : nouveau changement, preuve réutilisée',async()=>{
  const state=await baseline();await collect(state,'<html>B</html>',d2);const e=await collect(state,'<html>A</html>',d3);assert.equal(e.type,'CHANGED');assert.equal(Object.keys(state.snapshots).length,2);validateState(state);
});
test('304 : requête conditionnelle et conservation de preuve',async()=>{
  const state=await baseline();const e=await collectSource(state,source,{now:()=>d2,fetchImpl:async(url,options)=>{assert.equal(url,source.url);assert.equal(options.headers['If-None-Match'],'"a"');assert.equal(options.redirect,'manual');return reply(null,304);}});
  assert.equal(e.type,'NOT_MODIFIED');assert.equal(e.previousDigest,e.digest);assert.equal(state.sources[source.id].lastSuccessful.on,d2);validateState(state);
});
test('304 sans preuve : erreur, pas de faux succès',async()=>{
  const state=emptyState();const e=await collectSource(state,source,{fetchImpl:async()=>reply(null,304),now:()=>d1});assert.equal(e.type,'ERROR');assert.equal(e.digest,null);assert.equal(state.sources[source.id].lastSuccessful,null);validateState(state);
});
test('erreur réseau conservée, dernier succès inchangé, santé ERROR',async()=>{
  const state=await baseline(),prev=structuredClone(state.sources[source.id].lastSuccessful);
  const event=await collectSource(state,source,{fetchImpl:async()=>{throw new Error('test réseau');},now:()=>d2});
  assert.equal(event.type,'ERROR');assert.deepEqual(state.sources[source.id].lastSuccessful,prev);assert.equal(summarize(state,[source],d2)[0].health,'ERROR');validateState(state);
});
test('reprise après échec : comparaison avec dernier succès',async()=>{
  const state=await baseline();await collectSource(state,source,{fetchImpl:async()=>reply('oops',500),now:()=>d2});const event=await collect(state,'<html>B</html>',d3);assert.equal(event.type,'CHANGED');assert.equal(summarize(state,[source],d3)[0].health,'OK');validateState(state);
});
test('redirection interdite, aucune deuxième requête',async()=>{
  const state=emptyState();let calls=0;const e=await collectSource(state,source,{fetchImpl:async()=>{calls++;return reply(null,302,{location:'https://example.org/'});},now:()=>d1});
  assert.equal(calls,1);assert.equal(e.type,'ERROR');assert.match(e.error,/302/);validateState(state);
});
test('type inattendu refusé',async()=>{const state=emptyState();const e=await collectSource(state,source,{fetchImpl:async()=>reply('foo',200,{'content-type':'application/json'}),now:()=>d1});assert.equal(e.type,'ERROR');assert.match(e.error,/Type/);});
test('corps vide refusé',async()=>{const e=await collect(emptyState(),'');assert.equal(e.type,'ERROR');assert.match(e.error,/vide/);});
test('taille déclarée excessive refusée',async()=>{const e=await collect(emptyState(),'A',d1,{'content-length':String(MAX_BYTES+1)});assert.equal(e.type,'ERROR');assert.match(e.error,/Taille/);});
test('taille réelle excessive refusée',async()=>{const e=await collect(emptyState(),'A'.repeat(MAX_BYTES+1));assert.equal(e.type,'ERROR');assert.match(e.error,/Taille/);});
test('URL usurpée rejetée avant réseau',async()=>{let calls=0;await assert.rejects(collectSource(emptyState(),{...source,url:'https://www.banque-france.fr.evil.example/'},{fetchImpl:async()=>{calls++;return reply('A');},now:()=>d1}),/URL/);assert.equal(calls,0);});
test('URL changée sous même identifiant : rejet explicite',async()=>{const state=await baseline();await assert.rejects(collectSource(state,{...source,url:'https://www.banque-france.fr/'},{now:()=>d2}),/Changement d’URL/);});
test('collecte antidatée interdite',async()=>assert.rejects(collect(await baseline(),'B','2026-12-28T08:00:00.000Z'),/antidatée/));
test('fraîcheur : jamais collecté et obsolète distincts',async()=>{assert.equal(summarize(emptyState(),[source],d1)[0].health,'NEVER_COLLECTED');const state=await baseline();assert.equal(summarize(state,[source],'2027-01-02T08:00:00.000Z')[0].health,'STALE');});
test('base durable : roundtrip et preuve intègre',async()=>{const dir=await mkdtemp(join(tmpdir(),'regula-'));try{const p=join(dir,'state.json'),state=await baseline();await saveState(p,state);assert.deepEqual(await loadState(p),state);assert.equal((await readFile(p,'utf8')).endsWith('\n'),true);}finally{await rm(dir,{recursive:true,force:true});}});
test('corruption de preuve : refus de relecture',async()=>{const dir=await mkdtemp(join(tmpdir(),'regula-'));try{const p=join(dir,'state.json'),state=await baseline();state.snapshots[Object.keys(state.snapshots)[0]].bodyBase64='YWJjZA==';await writeFile(p,JSON.stringify(state));await assert.rejects(loadState(p),/Intégrité/);}finally{await rm(dir,{recursive:true,force:true});}});
test('journal corrompu : refus de relecture',async()=>{const state=await baseline();state.journal[0].seq=9;assert.throws(()=>validateState(state),/Journal/);});
test('verrou : deuxième processus refusé, libération après utilisation',async()=>{const dir=await mkdtemp(join(tmpdir(),'regula-'));try{const p=join(dir,'state.json');await withLock(p,async()=>assert.rejects(withLock(p,async()=>{}),{code:'EEXIST'}));await withLock(p,async()=>{});}finally{await rm(dir,{recursive:true,force:true});}});
test('règles non activées : journal de veille n’a aucun accès au moteur',async()=>{const state=await baseline();const e=await collect(state,'<html>Nouvelle règle potentielle</html>',d2);assert.equal(e.candidate.activatesRule,false);assert.equal(Object.hasOwn(state,'rules'),false);});
