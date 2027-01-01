import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderAnomalyTimeline} from '../src/core/maestro-anomaly-view.js';
import {renderAnomalyList} from '../src/core/maestro-anomaly-list-view.js';
function fixture(){
 const doc={createElement(tag){return {ownerDocument:doc,tag,textContent:'',value:'',children:[],style:{},events:{},setAttribute(k,v){this[k]=v;},append(...nodes){this.children.push(...nodes);},replaceChildren(...nodes){this.children=nodes;},addEventListener(k,f){this.events[k]=f;}};}};
 return doc.createElement('div');
}
const entry={id:'a',tenantId:'t',projectId:'p',code:'UNKNOWN',status:'diagnosing',assignee:'architecte',occurrences:2,firstSeen:'2026-12-31',lifecycle:[{from:'retesting',to:'diagnosing',actor:'tester',action:'fail',at:'2026-12-31',evidence:'receipt-1'}]};
test('timeline shows actual stage and preserves failed test evidence',()=>{
 const root=fixture();renderAnomalyTimeline(root,entry);
 const list=root.children[1],detail=root.children[2];
 assert.equal(list.children.length,6);assert.equal(list.children[1].children[0]['aria-current'],'step');
 assert.match(detail.children[2].textContent,/receipt-1/);
 list.children[2].children[0].events.click();assert.equal(detail.children[0].textContent,'Recette');
 assert.match(detail.children[1].textContent,/fail/);
});
test('anomaly list filters and rejects foreign scope',()=>{
 const root=fixture(),scope={tenantId:'t',projectId:'p'};
 renderAnomalyList(root,{...scope,entries:[entry]});
 const status=root.children[1].children[0],list=root.children[3],detail=root.children[4];
 list.children[1].events.click();assert.equal(detail.children[0].textContent,'Cycle de vie de l’anomalie');
 status.value='closed';status.events.change();assert.match(list.children[0].textContent,/0 anomalie/);assert.equal(detail.children.length,0);
 assert.throws(()=>renderAnomalyList(root,{...scope,entries:[{...entry,tenantId:'other'}]}),/INVALID_ANOMALY_SCOPE/);
});
