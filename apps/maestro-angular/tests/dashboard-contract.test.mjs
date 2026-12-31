import {test} from 'node:test';
import assert from 'node:assert/strict';
import {isDashboardResponse as angular} from '../.test-build/dashboard-contract.js';
import {isDashboardResponse as legacy} from '../../../src/contracts/maestro-api-validation.js';
const scope={tenantId:'tenant',projectId:'project'};
const task={runId:'run',key:'task',agent:'architecte',state:'completed',quality:'GO',expectedCommit:'a'.repeat(40),receipt:'proof'};
const valid={...scope,tasks:[task],totalTasks:1,counts:{GO:1,NO_GO:0,UNDETERMINED:0}};
const cases=[
 ['valid',valid,true],
 ['wrong tenant',{...valid,tenantId:'other'},false],
 ['wrong project',{...valid,projectId:'other'},false],
 ['duplicate',{...valid,tasks:[task,task],totalTasks:2,counts:{GO:2,NO_GO:0,UNDETERMINED:0}},false],
 ['wrong count',{...valid,counts:{GO:0,NO_GO:0,UNDETERMINED:0}},false],
 ['missing proof',{...valid,tasks:[{...task,receipt:null}]},false],
 ['invalid commit',{...valid,tasks:[{...task,expectedCommit:'invalid'}]},false],
 ['premature qualification',{...valid,tasks:[{...task,state:'running'}]},false],
 ['unknown agent',{...valid,tasks:[{...task,agent:'unknown'}]},false],
 ['empty',{...scope,tasks:[],totalTasks:0,counts:{GO:0,NO_GO:0,UNDETERMINED:0}},true]
];
for(const [name,value,expected] of cases)test('dashboard parity: '+name,()=>{assert.equal(legacy(value,scope),expected);assert.equal(angular(value,scope),expected);});
