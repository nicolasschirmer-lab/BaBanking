import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fallbackScopeKey,orderFallbackScan} from '../src/core/maestro-fallback-scan-order.js';
const entry=(projectId,tenantId='t',runId='r')=>({scope:{tenantId,projectId,runId}});
const names=entries=>entries.map(x=>x.entry.scope.projectId);
test('stable order ignores input permutation and duplicate scopes',()=>{assert.deepEqual(names(orderFallbackScan([entry('c'),entry('a'),entry('b'),entry('a')])),['a','b','c']);});
test('resume after deleted key and wrap at end',()=>{const after=fallbackScopeKey(entry('b').scope);assert.deepEqual(names(orderFallbackScan([entry('d'),entry('a'),entry('c')],after)),['c','d','a']);assert.deepEqual(names(orderFallbackScan([entry('a'),entry('c')],fallbackScopeKey(entry('z').scope))),['a','c']);});
test('scope includes tenant and run and rejects malformed identifiers',()=>{assert.equal(orderFallbackScan([entry('a','t'),entry('a','u'),entry('a','t','s')]).length,3);assert.throws(()=>fallbackScopeKey(entry('../a').scope),/INVALID_SCOPE/);assert.throws(()=>orderFallbackScan(null),/INVALID_SCAN/);});
