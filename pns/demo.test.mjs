import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseCsv,mapRows} from './import.mjs';
import {compareSnapshots} from './compare.mjs';
import {allocateCumulative} from './allocate.mjs';
import {exportAllocations} from './export.mjs';
const load=name=>{const p=parseCsv(readFileSync(new URL('./demo/'+name,import.meta.url),'utf8'));return mapRows(p,Object.fromEntries(p.headers.map(k=>[k,k])))};
test('demo cumulative import comparison allocation export',()=>{
const a=load('j-1.csv'),b=load('j.csv');
const c=compareSnapshots(a,b,{tenantId:'demo',mode:'cumulative'});
assert.equal(c.totals[0].opening,'140000');assert.equal(c.totals[0].closing,'50500');assert.equal(c.totals[0].balanced,true);
assert.equal(c.rows.filter(r=>r.status==='added').length,4);
const l=allocateCumulative(b,{tenantId:'demo',completeHistory:true});
assert.equal(l.allocations.length,3);assert.equal(l.balances.reduce((s,r)=>s+BigInt(r.residualMinor),0n),50000n);
assert.equal(l.anomalies[0].code,'OD_REVIEW');assert.ok(exportAllocations(l.allocations).includes('"R001"'));
});
