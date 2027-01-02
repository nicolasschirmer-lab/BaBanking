import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import * as toolbox from '../toolbox.js';
import {renderFinance} from '../finance-ui.js';
import {fixture,flatten} from './dom-fixture.mjs';

const marker = '<img src=x onerror="globalThis.__BA_TEST=1">';
const attribute = '"><svg onload="globalThis.__BA_TEST=1">';

test('SEC-HTML-01 toolbox project name does not break the subject attribute', () => {
  const name = attribute + '&';
  const markup = toolbox.render({project:{name}}, 'docs');
  assert.ok(markup.includes('value="&quot;&gt;&lt;svg onload=&quot;globalThis.__BA_TEST=1&quot;&gt;&amp;"'));
  assert.ok(!markup.includes('<svg onload'));
});

function toolFixture(run) {
  const original = Object.getOwnPropertyDescriptor(globalThis,'document');
  const originalData = Object.getOwnPropertyDescriptor(globalThis,'FormData');
  const f=fixture();
  for(const name of ['taeg','amort','fact']){
   f.add('form',name+'-form');f.add('section',name+'-result');
  }
  f.add('button','csv-amort');
  globalThis.document=f.doc;
  globalThis.FormData=class {constructor(form){return form.entries;}};
  try {
    toolbox.bind({});
    const submit=(name,entries)=>{
      const form=f.get(name+'-form');form.entries=entries;
      form.events.submit({preventDefault(){}});return f.get(name+'-result');
    };
    return run(submit,f);
  } finally {
    for(const [name,descriptor] of [['document',original],['FormData',originalData]]) {
      if(descriptor)Object.defineProperty(globalThis,name,descriptor); else delete globalThis[name];
    }
  }
}

test('SEC-HTML-02 toolbox rejects hostile numeric input without markup interpolation', () => {
  toolFixture(submit=>{
    const rendered=submit('taeg',[['capital',marker],['rate','3.5'],['months','240'],['fees','0'],['insurance','0']]);
    assert.equal(rendered.children[0].className,'notice warn');
    assert.ok(!rendered.textContent.includes(marker));assert.ok(!flatten(rendered).some(n=>n.tag==='img'));
  });
});

test('SEC-HTML-03 toolbox error sink preserves a synthetic hostile exception as literal text', () => {
  toolFixture(submit=>{
    const rendered=submit('taeg',[['capital',{valueOf(){throw new Error(marker);}}]]);
    assert.equal(rendered.children[0].className,'notice warn');
    assert.equal(rendered.textContent,marker);assert.ok(!flatten(rendered).some(n=>n.tag==='img'));
  });
});

test('SEC-HTML-04 finance uses a fixed DOM form and textContent for invalid input', () => {
  const f=fixture(),host=f.add('main','probe');
  renderFinance(host,'Crédit',{document:f.doc,download(){assert.fail('unexpected download');}});
  assert.equal(f.get('rate').value,'3.5');
  f.get('cap').value=marker;f.get('calc').onclick();
  assert.match(f.get('out').textContent,/Simulation impossible/);
  assert.equal(f.get('csv'),null);assert.ok(!flatten(host).some(n=>n.tag==='img'));
  const count=host.children.length;
  assert.throws(()=>renderFinance(host,marker,{document:f.doc,download(){}}),/inconnu/);
  assert.equal(host.children.length,count);
});

function diagramFixture(data) {
  const f=fixture();
  f.add('main','diagram');const projects=f.add('select','projects');projects.value='test';
  f.add('button','create');
  const localStorage={getItem:()=>JSON.stringify(data),setItem(){}};
  runInNewContext(readFileSync(new URL('../editor.js',import.meta.url),'utf8'),{
    document:f.doc,localStorage,Option:f.Option,console
  });
  return {...f,svg:()=>flatten(f.get('board'))};
}

test('SEC-HTML-05 diagram persisted label is written as SVG text, not markup',()=>{
  const label='<svg onload=BA_TEST>';
  const f=diagramFixture({nodes:[{id:'one',type:'Tâche',label,x:100,y:100,rules:marker}],edges:[]});
  assert.equal(f.get('board').namespaceURI,'http://www.w3.org/2000/svg');
  assert.equal(f.get('notation').value,'BPMN');
  assert.equal(f.svg().find(e=>e.tag==='text').textContent,label);
  assert.ok(f.svg().every(e=>!Object.keys(e.attrs).some(k=>/^on/i.test(k))));
  f.get('specDiagram').onclick();
  assert.ok(f.get('specOutput').value.includes(marker));
});

test('SEC-HTML-06 imported diagram payload remains a text label after redraw',async()=>{
  const f=diagramFixture({nodes:[],edges:[]});
  const label='<svg onload=BA_TEST>';
  const content={nodes:[{id:'one',type:'Tâche',label,x:100,y:100,rules:marker}],edges:[]};
  await f.get('importDiagram').onchange({target:{files:[{text:async()=>JSON.stringify(content)}]}});
  assert.equal(f.svg().find(e=>e.tag==='text').textContent,label);
  assert.ok(f.svg().every(e=>!Object.keys(e.attrs).some(k=>/^on/i.test(k))));
});

test('SEC-HTML-07 nominal toolbox TAEG and factoring keep metric DOM',()=>{
 toolFixture(submit=>{
   const credit=submit('taeg',Object.entries({capital:200000,rate:3.5,months:240,fees:2500,insurance:35}));
   assert.equal(flatten(credit).filter(n=>n.className==='result').length,6);
   assert.match(credit.textContent,/TAEG annuel indicatif/);
   const fact=submit('fact',Object.entries({receivables:100000,advance:90,reserve:10,revenue:1200000,average:150000,rate:4.5,days:30}));
   assert.equal(flatten(fact).filter(n=>n.className==='result').length,5);
   assert.match(fact.textContent,/Financement net indicatif/);
 });
});

test('SEC-HTML-08 amortization table uses real cells and invalid recalculation disables export',()=>{
 toolFixture((submit,f)=>{
  const result=submit('amort',Object.entries({capital:200000,rate:3.5,months:12,defer:1,insurance:35}));
  const nodes=flatten(result);
  assert.equal(nodes.filter(n=>n.tag==='tr').length,13);
  assert.equal(nodes.filter(n=>n.tag==='th'&&n.scope==='col').length,6);
  assert.equal(nodes.filter(n=>n.tag==='td').length,72);
  assert.equal(f.get('csv-amort').disabled,false);
  submit('amort',Object.entries({capital:marker,rate:3.5,months:12,defer:1,insurance:35}));
  assert.equal(f.get('csv-amort').disabled,true);
  assert.equal(result.children[0].className,'notice warn');
  assert.equal(flatten(result).filter(n=>n.tag==='table').length,0);
 });
});

test('SEC-HTML-09 offline fallback uses only versioned hardened precache',async()=>{
 let fetchHandler,pending,cacheName;
 runInNewContext(readFileSync(new URL('../service-worker.js',import.meta.url),'utf8'),{
  self:{addEventListener:(name,fn)=>{if(name==='fetch')fetchHandler=fn;}},
  fetch:async()=>{throw Error('offline');},
  caches:{open:async name=>{cacheName=name;return {match:async request=>request};},match(){assert.fail('global stale cache lookup');}}
 });
 const request={method:'GET',url:'/finance-ui.js'};
 fetchHandler({request,respondWith:p=>pending=p});assert.equal(await pending,request);
 assert.equal(cacheName,'ba-v3-r86-dom-hardening-1');
});
