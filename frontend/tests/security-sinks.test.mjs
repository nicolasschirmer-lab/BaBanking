import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const files=['main.ts','banking/pns/angular/pns-workbench.ts','banking/pns/angular/pns-mapping.ts','quality/angular/quality-shell.ts','quality/angular/quality.routes.ts','quality/angular/quality-assessment.ts','quality/angular/quality-references.ts'];
const forbidden=[/\b(?:innerHTML|outerHTML|insertAdjacentHTML)\b/,/\bbypassSecurityTrust\w*\b/,/\beval\s*\(/,/\bnew\s+Function\s*\(/];
for(const file of files)test('targeted unsafe DOM guard: '+file,()=>{const source=readFileSync(new URL('../src/'+file,import.meta.url),'utf8');for(const pattern of forbidden)assert.doesNotMatch(source,pattern);});
// This lexical guard is intentionally limited; it does not replace browser tests or SAST.
