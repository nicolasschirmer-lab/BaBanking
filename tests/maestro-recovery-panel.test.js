import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mountRecoveryPanel} from '../src/core/maestro-recovery-panel.js';
function fixture(){
 const doc={createElement(tag){return {ownerDocument:doc,tag,textContent:'',children:[],events:{},setAttribute(k,v){this[k]=v;},append(...nodes){this.children.push(...nodes);},replaceChildren(...nodes){this.children=nodes;},addEventListener(k,f){this.events[k]=f;}};}};
 const panel=doc.createElement('section'),controller=new AbortController(),calls=[],ids=[];
 let authenticated=true;
 mountRecoveryPanel(panel,{session:{isAuthenticated:()=>authenticated,credential:()=> 'token'},tenantId:'t',projectId:'p',fetchImpl:(url,options)=>new Promise(resolve=>calls.push({url,options,resolve})),signal:controller.signal,runId:'r1',onRunId:id=>ids.push(id),isDisposed:()=>false});
 const [label,submit,result]=panel.children;
 return {input:label.children[0],submit,result,calls,ids,controller,logout:()=>{authenticated=false;}};
}
test('editing run identifier aborts pending request and clears old diagnostic',async()=>{
 const f=fixture();f.submit.events.click();assert.equal(f.calls.length,1);
 f.input.value='r2';f.input.events.input();assert.equal(f.calls[0].options.signal.aborted,true);assert.deepEqual(f.result.children,[]);
 f.calls[0].resolve({ok:true,json:async()=>({tenantId:'t',projectId:'p',runId:'r1',status:'TERMINAL'})});
 await Promise.resolve();await Promise.resolve();assert.deepEqual(f.result.children,[]);
 f.submit.events.click();assert.match(f.calls[1].url,/runId=r2/);assert.equal(f.ids.at(-1),'r2');
 f.controller.abort();assert.equal(f.calls[1].options.signal.aborted,true);
});
test('inactive or unauthenticated panel cannot initiate a request',()=>{
 const f=fixture();f.logout();f.submit.events.click();assert.equal(f.calls.length,0);
 const g=fixture();g.controller.abort();g.submit.events.click();assert.equal(g.calls.length,0);
});
