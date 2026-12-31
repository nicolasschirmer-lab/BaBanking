import {test} from 'node:test';
import assert from 'node:assert/strict';
import {classifyMaestroError} from '../src/core/maestro-error-policy.js';
test('classifies known errors without permitting automatic retry or leaking unknown messages',()=>{
 assert.deepEqual(classifyMaestroError(Error('UNTRUSTED_ARCHIVE_HOST')),{code:'UNTRUSTED_ARCHIVE_HOST',category:'security',automaticRetry:false});
 assert.equal(classifyMaestroError('SUBMISSION_UNCERTAIN').category,'external');
 assert.equal(classifyMaestroError('AMBIGUOUS_RECEIPTS').category,'evidence');
 assert.equal(classifyMaestroError('MISSING_EXPECTED_COMMIT').category,'configuration');
 assert.deepEqual(classifyMaestroError(Error('secret fixture token')),{code:'UNCLASSIFIED_ERROR',category:'unknown',automaticRetry:false});
});
