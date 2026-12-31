import {test} from 'node:test';
import assert from 'node:assert/strict';
import {requestError,connectionRequired,moduleMessages} from '../.test-build/user-messages.js';
for(const module of ['tasks','anomalies','recovery']){
 test(module+' access denied',()=>assert.equal(requestError(Error('FORBIDDEN'),module),'Accès refusé. Vérifiez vos droits.'));
 test(module+' missing context',()=>assert.equal(requestError(Error('INVALID_REQUEST'),module),connectionRequired));
 test(module+' invalid scope',()=>assert.match(requestError(Error('SCOPE'),module),/contexte/));
 test(module+' unavailable and unknown errors',()=>{
  assert.equal(requestError(Error('UNAVAILABLE'),module),moduleMessages[module].unavailable);
  assert.equal(requestError(Error('private server detail'),module),moduleMessages[module].unavailable);
  assert.equal(requestError(null,module),moduleMessages[module].unavailable);
 });
}
