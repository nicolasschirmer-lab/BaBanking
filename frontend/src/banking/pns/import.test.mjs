import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCsv,mapRows} from './import.mjs';
test('BOM quoted separators and multiline',()=>assert.deepEqual(parseCsv('\uFEFFa;b\r\n"x;y";"z\nq"\r\n').rows,[['x;y','z\nq']]));
test('escaped quote',()=>assert.deepEqual(parseCsv('a\n"x""y"').rows,[['x"y']]));
test('invalid quote',()=>assert.throws(()=>parseCsv('a\n"x'),/UNCLOSED/));
test('duplicate headers',()=>assert.throws(()=>parseCsv('a;a\n1;2'),/HEADERS/));
test('ragged rows',()=>assert.throws(()=>parseCsv('a;b\n1'),/COLUMN_COUNT/));
test('mapping',()=>{const keys=['adherentId','debtorId','currency','entryId','kind','signedAmountMinor'];const p=parseCsv('A;D;C;I;K;M\na;d;EUR;f;invoice;100');assert.equal(mapRows(p,Object.fromEntries(keys.map((k,i)=>[k,p.headers[i]])))[0].signedAmountMinor,'100')});
