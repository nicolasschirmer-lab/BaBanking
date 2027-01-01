import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createAnomalyScheduler} from '../src/core/maestro-anomaly-scheduler.js';
function clock(){
 let id=0;const jobs=new Map();
 return {schedule:(fn,ms)=>{jobs.set(++id,{fn,ms});return id},cancel:id=>jobs.delete(id),jobs,fire(){const [key,job]=jobs.entries().next().value;jobs.delete(key);job.fn();}};
}
const flush=async()=>{await Promise.resolve();await Promise.resolve();};
test('scheduler starts only once, waits for completion and stops without rescheduling',async()=>{
 const c=clock();let resolve,calls=0;
 const s=createAnomalyScheduler({...c,authorize:()=>true,monitor:{tick:()=>{calls++;return new Promise(r=>resolve=r)}}});
 assert.equal(s.start(),true);assert.equal(s.start(),false);
 assert.equal([...c.jobs.values()][0].ms,60000);
 c.fire();assert.equal(calls,1);assert.equal(s.status().inFlight,true);assert.equal(c.jobs.size,0);
 assert.equal(s.stop(),true);assert.equal(s.start(),false);
 resolve({results:[1,2]});await flush();
 assert.equal(s.status().inFlight,false);assert.equal(c.jobs.size,0);
 assert.equal(s.history()[0].processed,2);
 assert.equal(s.start(),true);assert.equal(s.stop(),true);assert.equal(c.jobs.size,0);
});
test('scheduler handles errors, bounded history and revoked permission',async()=>{
 const c=clock();let allowed=true,calls=0;
 const s=createAnomalyScheduler({...c,authorize:()=>allowed,intervalMs:1000,maxHistory:2,onEvent:()=>{throw Error('sink')},monitor:{tick:async()=>{if(++calls===1)throw Error('secret');return {results:[]}}}});
 s.start();c.fire();await flush();
 assert.equal(s.history()[0].reason,'SCHEDULER_TICK_FAILED');assert.equal(c.jobs.size,1);
 c.fire();await flush();assert.equal(s.history()[1].state,'completed');
 allowed=false;c.fire();await flush();
 assert.equal(s.status().active,false);assert.equal(c.jobs.size,0);assert.equal(calls,2);
 assert.equal(s.history().length,2);assert.equal(s.history()[1].reason,'FORBIDDEN');
 assert.equal(JSON.stringify(s.history()).includes('secret'),false);
});
test('scheduler denies default authorization and invalid intervals',()=>{
 const c=clock(),monitor={tick:async()=>({})};
 const s=createAnomalyScheduler({...c,monitor});
 assert.equal(s.start(),false);assert.equal(s.stop(),false);assert.equal(c.jobs.size,0);
 assert.throws(()=>createAnomalyScheduler({monitor,intervalMs:1}),/INVALID_SCHEDULER/);
});
