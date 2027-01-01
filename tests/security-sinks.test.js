import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import * as toolbox from '../toolbox.js';
import {renderFinance} from '../finance-ui.js';

const marker = '<img src=x onerror="globalThis.__BA_TEST=1">';
const attribute = '"><svg onload="globalThis.__BA_TEST=1">';
const escaped = '&lt;img src=x onerror=&quot;globalThis.__BA_TEST=1&quot;&gt;';

test('SEC-HTML-01 toolbox project name does not break the subject attribute', () => {
  const name = attribute + '&';
  const markup = toolbox.render({project:{name}}, 'docs');
  assert.ok(markup.includes('value="&quot;&gt;&lt;svg onload=&quot;globalThis.__BA_TEST=1&quot;&gt;&amp;"'));
  assert.ok(!markup.includes('<svg onload'));
});

function toolFixture(run) {
  const original = Object.getOwnPropertyDescriptor(globalThis,'document');
  const originalData = Object.getOwnPropertyDescriptor(globalThis,'FormData');
  const handlers = {};
  const elements = {'taeg-form':{addEventListener:(type,fn)=>handlers[type]=fn},
    'taeg-result':{innerHTML:''}};
  globalThis.document = {querySelector:s=>elements[s.slice(1)]||null,getElementById:s=>elements[s]||null};
  globalThis.FormData = class {constructor(form){return form.entries;}};
  try {
    toolbox.bind({});
    return run((entries)=>{elements['taeg-form'].entries=entries;
      handlers.submit({preventDefault(){}});return elements['taeg-result'].innerHTML;});
  } finally {
    for(const [name,descriptor] of [['document',original],['FormData',originalData]]) {
      if(descriptor)Object.defineProperty(globalThis,name,descriptor); else delete globalThis[name];
    }
  }
}

test('SEC-HTML-02 toolbox rejects hostile numeric input without markup interpolation', () => {
  toolFixture(submit=>{
    const rendered=submit([['capital',marker],['rate','3.5'],['months','240'],['fees','0'],['insurance','0']]);
    assert.match(rendered,/<div class="notice warn">/);
    assert.ok(!rendered.includes(marker));assert.ok(!rendered.includes('<img'));
  });
});

test('SEC-HTML-03 toolbox error sink escapes even a synthetic hostile exception', () => {
  toolFixture(submit=>{
    // Synthetic exceptional input to exercise the catch sink, not a browser FormData claim.
    const rendered=submit([['capital',{valueOf(){throw new Error(marker);}}]]);
    assert.ok(rendered.includes(escaped));assert.ok(!rendered.includes('<img'));
  });
});

test('SEC-HTML-04 finance uses a fixed form and textContent for invalid input', () => {
  const ids=new Map();const markup=[];
  const doc={getElementById:id=>ids.get(id)||null,createElement:()=>({})};
  const host={insertAdjacentHTML(_where,s){markup.push(s);
    for(const m of s.matchAll(/<input id="([^"]+)"[^>]*value="([^"]+)"/g))ids.set(m[1],{value:m[2]});
    ids.set('calc',{});ids.set('out',{textContent:'',set innerHTML(_){assert.fail('dynamic HTML sink');}});
  },append(){assert.fail('invalid input must not generate export');}};
  renderFinance(host,'Crédit',{document:doc,download(){assert.fail('unexpected download');}});
  ids.get('cap').value=marker;ids.get('calc').onclick();
  assert.match(ids.get('out').textContent,/Simulation impossible/);
  assert.ok(!markup.join('').includes(marker));
  assert.throws(()=>renderFinance(host,marker,{document:doc,download(){}}),/inconnu/);
  assert.equal(markup.length,1);
});

function diagramFixture(data) {
  const htmlWrites=[];
  const elements=new Map();
  class Element {
    constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.textContent='';this.value='';}
    set innerHTML(v){htmlWrites.push([this.tag,v]);}
    append(e){this.children.push(e);}
    replaceChildren(...e){this.children=e;}
    setAttribute(k,v){this.attrs[k]=String(v);}
    addEventListener(){}
  }
  const get=id=>{if(!elements.has(id))elements.set(id,new Element(id));return elements.get(id);};
  get('notation').value='BPMN';
  const localStorage={getItem:()=>JSON.stringify(data),setItem(){}};
  runInNewContext(readFileSync(new URL('../editor.js',import.meta.url),'utf8'),{
    document:{getElementById:get,createElementNS:(_ns,tag)=>new Element(tag)},
    localStorage,Option:class{},console
  });
  const flatten=e=>[e,...e.children.flatMap(flatten)];
  return {htmlWrites,get,svg:()=>flatten(get('board'))};
}

test('SEC-HTML-05 diagram persisted label is written as SVG text, not markup',()=>{
  const label='<svg onload=BA_TEST>';
  const f=diagramFixture({nodes:[{id:'one',type:'Tâche',label,x:100,y:100,rules:marker}],edges:[]});
  assert.equal(f.htmlWrites.length,1);
  assert.equal(f.htmlWrites[0][0],'diagram');
  assert.ok(!f.htmlWrites[0][1].includes(label));
  assert.equal(f.svg().find(e=>e.tag==='text').textContent,label);
  assert.ok(f.svg().every(e=>!Object.keys(e.attrs).some(k=>/^on/i.test(k))));
  f.get('specDiagram').onclick();
  assert.ok(f.get('specOutput').value.includes(marker));
  assert.equal(f.htmlWrites.length,1);
});

test('SEC-HTML-06 imported diagram payload remains a text label after redraw',async()=>{
  const f=diagramFixture({nodes:[],edges:[]});
  const label='<svg onload=BA_TEST>';
  const content={nodes:[{id:'one',type:'Tâche',label,x:100,y:100,rules:marker}],edges:[]};
  await f.get('importDiagram').onchange({target:{files:[{text:async()=>JSON.stringify(content)}]}});
  assert.equal(f.svg().find(e=>e.tag==='text').textContent,label);
  assert.equal(f.htmlWrites.length,1);
});
