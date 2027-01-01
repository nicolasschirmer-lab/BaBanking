import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createAnomalyAccess} from '../src/core/maestro-anomaly-access.js';

for(const mode of ['grant','session','none']){
 test('anomaly collection rechecks '+mode,async()=>{
  const principal={id:'u',tenantId:'t'};
  let active=true,allowed=true;
  const entry={tenantId:'t',projectId:'p'};
  const read=createAnomalyAccess({
   sessions:{authenticate:async()=>active?principal:null},
   findGrants:async()=>allowed?[{userId:'u',tenantId:'t',projectId:'p',action:'anomaly:read'}]:[],
   listAnomalies:async()=>{if(mode==='grant')allowed=false;if(mode==='session')active=false;return [entry];}
  });
  const result=read({credential:'token',projectId:'p'});
  if(mode==='none')assert.deepEqual(await result,{tenantId:'t',projectId:'p',entries:[entry]});
  else await assert.rejects(result,mode==='grant'?/FORBIDDEN/:/UNAUTHENTICATED/);
 });
}
