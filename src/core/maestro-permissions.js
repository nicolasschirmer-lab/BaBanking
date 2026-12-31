// MAE-006 — pure authorization decision. Inputs must be server-authenticated.
import {isNonEmptyString as valid} from './validation-primitives.js';
const actions=Object.freeze({read:1,diagnose:1,test:1,configure:2,propose_fix:2,qualify:3,deploy:3,migrate:3,delete_irreversible:4,modify_shared_core:4});
const levels=Object.freeze({observer:1,operator:2,administrator:3,supervised:4});
const owns=(o,k)=>Object.hasOwn(o,k);
export function authorize({grant,request,nowMs}){
 const deny=reason=>({allowed:false,reason});
 if(!grant||!request||!Number.isSafeInteger(nowMs)||nowMs<0)return deny('INVALID_CONTEXT');
 if(![grant.subjectId,grant.tenantId,grant.projectId,request.subjectId,request.tenantId,request.projectId].every(valid)||grant.subjectId!==request.subjectId||grant.tenantId!==request.tenantId||grant.projectId!==request.projectId)return deny('SCOPE_MISMATCH');
 if(grant.revoked!==false||!Number.isSafeInteger(grant.expiresAt)||nowMs>=grant.expiresAt)return deny('INACTIVE_GRANT');
 if(!owns(actions,request.action)||!owns(levels,grant.level)||!Array.isArray(grant.actions)||!grant.actions.includes(request.action))return deny('NOT_GRANTED');
 const risk=actions[request.action],level=levels[grant.level];
 if(risk===4)return deny('CENTRAL_ONLY');
 if(level===1&&request.action!=='read'||level===2&&!['read','diagnose','test'].includes(request.action))return deny('LEVEL_RESTRICTED');
 if(risk>=2&&request.prechecksPassed!==true)return deny('PRECHECK_REQUIRED');
 if(['configure','deploy','migrate'].includes(request.action)&&request.recoveryVerified!==true)return deny('RECOVERY_REQUIRED');
 if(request.action==='qualify'&&(!valid(request.authorId)||request.authorId===request.subjectId))return deny('INDEPENDENCE_REQUIRED');
 if(['deploy','migrate'].includes(request.action)&&(!valid(request.authorId)||!valid(request.qualifierId)||request.authorId===request.qualifierId||request.qualified!==true||request.approved!==true))return deny('QUALIFICATION_REQUIRED');
 if(request.automatic===true&&(level!==4||risk>=3))return deny('AUTOMATION_RESTRICTED');
 if(!Number.isSafeInteger(request.costCents)||request.costCents<0||!Number.isSafeInteger(grant.remainingBudgetCents)||grant.remainingBudgetCents<request.costCents)return deny('BUDGET_EXCEEDED');
 return {allowed:true,reason:'AUTHORIZED',risk};
}

