import test from 'node:test';
import assert from 'node:assert/strict';
import {createLicenseLedger} from '../src/core/maestro-license.js';
import {createBudget} from '../src/core/maestro-budget.js';
const tenantId='tenant',projectId='project',productId='banking';
const install=ledger=>ledger.install({tenantId,productId,licenseId:'license',planId:'demo',revision:1,status:'active',validFrom:100,validUntil:500,period:{periodId:'p1',start:100,end:500},features:[{featureId:'recette',projectIds:[projectId],actions:['test'],quotaUnits:2}]});
test('commercial quota and technical budget are independent, admission is not a debit or execution',()=>{
 const ledger=createLicenseLedger({tenantId,clock:()=>200});
 const budget=createBudget({tenantId,periodId:'p1',limitCents:10});
 install(ledger);
 const request={tenantId,projectId,productId,featureId:'recette',action:'test',units:1,subjectId:'alice',operationId:'op-1',costCents:11};
 const grant={tenantId,projectId,subjectId:'alice',expiresAt:500,revoked:false,level:'operator',actions:['test'],remainingBudgetCents:budget.snapshot().availableCents};
 assert.equal(ledger.authorizeAndConsume({grant,request}).reason,'TECHNICAL_BUDGET_EXCEEDED');
 assert.equal(ledger.snapshot({tenantId,productId}).features[0].usedUnits,0);
 assert.equal(ledger.authorizeAndConsume({grant,request:{...request,costCents:10}}).allowed,true);
 assert.equal(ledger.snapshot({tenantId,productId}).features[0].usedUnits,1);
 assert.equal(budget.snapshot().spentCents,0);
 assert.equal(budget.snapshot().reservedCents,0);
});
test('commercial admission cannot bypass autonomous technical risk guard',()=>{
 const ledger=createLicenseLedger({tenantId,clock:()=>200});install(ledger);
 const request={tenantId,projectId,productId,featureId:'recette',action:'test',units:1,subjectId:'alice',operationId:'op-1',costCents:0,automatic:true};
 const grant={tenantId,projectId,subjectId:'alice',expiresAt:500,revoked:false,level:'operator',actions:['test'],remainingBudgetCents:0};
 assert.equal(ledger.authorizeAndConsume({grant,request}).reason,'TECHNICAL_AUTOMATION_RESTRICTED');
 assert.equal(ledger.snapshot({tenantId,productId}).features[0].usedUnits,0);
 assert.equal(ledger.authorizeAndConsume({grant:{...grant,level:'supervised'},request}).allowed,true);
});
