import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const paths=['main.ts','banking/pns/angular/pns-workbench.ts','banking/pns/angular/pns-mapping.ts','quality/angular/quality-shell.ts','quality/angular/quality.routes.ts','quality/angular/quality-assessment.ts','quality/angular/quality-references.ts'];
for(const path of paths){
 test('targeted unsafe DOM guard: '+path,()=>{
  const source=readFileSync(new URL('../src/'+path,import.meta.url),'utf8');
  assert.doesNotMatch(source,/\b(?:innerHTML|outerHTML|insertAdjacentHTML|bypassSecurityTrust\w*|eval)\b/i);
 });
}
