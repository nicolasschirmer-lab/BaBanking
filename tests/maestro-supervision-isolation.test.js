import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSupervisionAccess} from '../src/core/maestro-supervision-access.js';
test('foreign tenant cannot read or control supervision even with matching project',async()=>{
 const access=createSupervisionAccess({scope:{tenantId:'a',projectId:'p'},sessions:{authenticate:async()=>({id:'u',tenantId:'b'})},findGrants:async()=>assert.fail('foreign tenant grant lookup'),runtime:{status:()=>assert.fail('foreign read'),start:()=>assert.fail('foreign control')}});
 const request={credential:'fixture',projectId:'p'};
 await assert.rejects(access.read(request),/FORBIDDEN/);
 await assert.rejects(access.control({...request,command:'start'}),/FORBIDDEN/);
});
