import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {renderFinance,creditScheduleCsv} from '../finance-ui.js';
import {simulateCredit} from '../finance.js';
function fixture(){
 const elements=new Map(),downloads=[];
 const doc={getElementById:id=>elements.get(id)||null,createElement:()=>({remove(){elements.delete(this.id);}})};
 const host={insertAdjacentHTML(_where,markup){
  for(const a of markup.matchAll(/<input id="([^"]+)"[^>]*value="([^"]+)"/g))elements.set(a[1],{value:a[2]});
  elements.set('calc',{});elements.set('out',{textContent:''});
 },append(e){elements.set(e.id,e);}};
 return {doc,host,elements,downloads,download:(...args)=>downloads.push(args)};
}
test('active credit screen computes, displays and exports the shared engine result',()=>{
 const f=fixture();renderFinance(f.host,'Crédit',{document:f.doc,download:f.download});
 f.elements.get('calc').onclick();
 const r=simulateCredit({capital:200000,rate:3.5,months:240,fees:1000,insurance:30});
 assert.match(f.elements.get('out').textContent,new RegExp(r.monthly.toFixed(2)));
 f.elements.get('csv').onclick();
 assert.deepEqual(f.downloads,[['amortissement.csv',creditScheduleCsv(r.rows),'text/csv']]);
 const rows=f.downloads[0][1].split('\n');assert.equal(rows.length,241);assert.equal(rows[0],'Mois;Mensualité;Intérêts;Capital;Solde');assert.equal(rows.at(-1).split(';').at(-1),'0.00');
});
test('invalid recalculation removes obsolete CSV and shows actionable feedback',()=>{
 const f=fixture();renderFinance(f.host,'Crédit',{document:f.doc,download:f.download});
 f.elements.get('calc').onclick();assert.ok(f.elements.get('csv'));
 f.elements.get('rate').value='';f.elements.get('calc').onclick();
 assert.equal(f.elements.has('csv'),false);assert.match(f.elements.get('out').textContent,/Complétez tous les champs/);
 f.elements.get('rate').value='-1';f.elements.get('calc').onclick();assert.match(f.elements.get('out').textContent,/Simulation impossible/);
});
test('active factoring screen retains the previous numbers and explicit 360 basis',()=>{
 const f=fixture();renderFinance(f.host,'Affacturage',{document:f.doc,download:f.download});
 f.elements.get('calc').onclick();const t=f.elements.get('out').textContent;
 assert.match(t,/Financement brut : 9000.00/);assert.match(t,/Commission : 100.00/);assert.match(t,/Intérêts estimés \(base 360\) : 75.00/);assert.match(t,/Net indicatif après frais : 8825.00/);
});
test('finance UI, facade and pure engine all in offline precache',async()=>{
 let handler,promise,assets;
 runInNewContext(readFileSync(new URL('../service-worker.js',import.meta.url),'utf8'),{self:{addEventListener:(name,fn)=>{if(name==='install')handler=fn;}},caches:{open:async()=>({addAll:async paths=>{assets=paths;}})}});
 handler({waitUntil:p=>{promise=p;}});await promise;
 for(const p of ['./finance-ui.js','./finance.js','./src/core/finance-engine.js'])assert.ok(assets.includes(p));
});
