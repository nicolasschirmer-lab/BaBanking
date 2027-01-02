import test from 'node:test';
import assert from 'node:assert/strict';
import {exportAllocations} from './export.mjs';
test('header and BOM',()=>assert.ok(exportAllocations([]).startsWith('\uFEFF"adherentId";')));
test('formula neutralization and quotes',()=>{const s=exportAllocations([{adherentId:'=1+1',debtorId:'D"1',currency:'EUR',sourceId:'P',targetId:'F',amountMinor:'40',residualMinor:'60',status:'PARTIAL'}]);assert.ok(s.includes('"\'=1+1"'));assert.ok(s.includes('"D""1"'));assert.ok(s.includes('"40";"60"'))});
test('reject invalid amount',()=>assert.throws(()=>exportAllocations([{amountMinor:'=1'}]),/INVALID_AMOUNT/));
