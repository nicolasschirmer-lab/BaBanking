import {test} from 'node:test';
import assert from 'node:assert/strict';
import {loadMaestroDashboard} from '../src/core/maestro-dashboard-browser.js';
function fixture(){
 const doc={createElement(tag){return {tag,textContent:'',children:[],style:{},setAttribute(k,v){this[k]=v;},append(...nodes){this.children.push(...nodes);}};}};
 return {ownerDocument:doc,children:[],replaceChildren(...nodes){this.children=nodes;}};
}
const base={tenantId:'t',projectId:'p',credential:'fixture'};
test('browser loader requires project and authentication before network',async()=>{
 for(const patch of [{projectId:''},{credential:''}]){
 const root=fixture();await loadMaestroDashboard({...base,...patch,root,fetchImpl:()=>assert.fail('unexpected fetch')});assert.equal(root.children[0].role,'status');
 }
});
test('browser loader renders authorized data and rejects foreign scope',async()=>{
 const root=fixture();
 const fetchImpl=async(url,options)=>{assert.equal(url,'/api/maestro/dashboard?projectId=p');assert.equal(options.headers.Authorization,'Bearer fixture');return Response.json({tenantId:'t',projectId:'p',tasks:[],totalTasks:0,counts:{GO:0,NO_GO:0,UNDETERMINED:0}});};
 await loadMaestroDashboard({...base,root,fetchImpl});assert.equal(root.children[0].tag,'section');assert.match(root.children[0].children[1].textContent,/GO : 0/);
 await loadMaestroDashboard({...base,root,fetchImpl:async()=>Response.json({tenantId:'other',projectId:'p',tasks:[],totalTasks:0,counts:{GO:0,NO_GO:0,UNDETERMINED:0}})});assert.equal(root.children[0].role,'alert');
});
test('browser loader handles denied unavailable and cancelled requests',async()=>{
 for(const status of [401,403,500]){
 const root=fixture();await loadMaestroDashboard({...base,root,fetchImpl:async()=>new Response(null,{status})});assert.equal(root.children[0].role,'alert');
 }
 const root=fixture(),controller=new AbortController();
 await loadMaestroDashboard({...base,root,signal:controller.signal,fetchImpl:async()=>{controller.abort();return Response.json({tenantId:'t',projectId:'p',tasks:[],totalTasks:0,counts:{GO:0,NO_GO:0,UNDETERMINED:0}});}});
 assert.match(root.children[0].textContent,/Chargement/);
});

test('browser loader rejects inconsistent dashboard counters',async()=>{const root=fixture();await loadMaestroDashboard({...base,root,fetchImpl:async()=>Response.json({tenantId:'t',projectId:'p',tasks:[],totalTasks:1,counts:{GO:0,NO_GO:0,UNDETERMINED:0}})});assert.equal(root.children[0].role,'alert');});
