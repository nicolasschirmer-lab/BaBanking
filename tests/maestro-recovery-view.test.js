import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderRecoveryStatus} from '../src/core/maestro-recovery-view.js';
function fixture(){
 const doc={createElement(tag){return {ownerDocument:doc,tag,textContent:'',children:[],setAttribute(k,v){this[k]=v;},append(...nodes){this.children.push(...nodes);},replaceChildren(...nodes){this.children=nodes;}};}};
 return doc.createElement('div');
}
test('recovery view announces unknown outcome without execution control',()=>{
 const root=fixture();renderRecoveryStatus(root,'MANUAL_UNKNOWN_OUTCOME');
 const panel=root.children[0];
 assert.equal(panel.role,'status');assert.equal(panel['aria-live'],'polite');
 assert.match(panel.children[1].textContent,/Ne relancez pas/);
 assert.ok(panel.children.every(n=>['h3','p'].includes(n.tag)));
});
test('new diagnostic replaces old content and unknown input is not echoed',()=>{
 const root=fixture();renderRecoveryStatus(root,'RECONCILE_WITH_AUTHORIZATION');
 renderRecoveryStatus(root,'<img onerror=alert(1)>');
 assert.equal(root.children.length,1);
 assert.equal(root.children[0].children[0].textContent,'Diagnostic indisponible');
 assert.match(root.children[0].children[2].textContent,/pas une autorisation/);
});
