import {test} from 'node:test';
import assert from 'node:assert/strict';
import {anomalyMessage} from '../src/core/maestro-anomaly-messages.js';
test('anomaly messages provide contextual French guidance without leaking raw errors',()=>{
 const cases=[['LEGACY_ATTEMPT_UNVERIFIED','Historique d’exécution incomplet'],['SUBMISSION_UNCERTAIN','Soumission non confirmée'],['INVALID_CLIENT','Configuration à vérifier'],['FORBIDDEN','Contrôle de sécurité non satisfait'],['INVALID_RECEIPT','Preuve d’exécution non exploitable'],['GITHUB_READ_FAILED','Service distant indisponible ou incertain'],['secret-token-fixture','Incident technique à analyser'],['__proto__','Incident technique à analyser']];
 for(const [code,title] of cases){
 const m=anomalyMessage(code);assert.equal(m.title,title);assert.ok(m.description.length>0);assert.ok(m.action.length>0);assert.equal(JSON.stringify(m).includes('secret-token-fixture'),false);assert.ok(Object.isFrozen(m));
 }
});
