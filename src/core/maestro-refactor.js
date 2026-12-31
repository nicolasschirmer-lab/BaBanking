// MAE-026 — local technical governance, not an execution or deployment agent.
// Inputs (principal, grants, classification and evidence) must be verified by a trusted server.
import {authorize} from './maestro-permissions.js';
import {isNonNegativeSafeInteger as count} from './validation-primitives.js';
const identifier=v=>typeof v==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(v);
const sha=v=>typeof v==='string'&&/^[a-f0-9]{40}$/.test(v);
const hash=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const fields=['scopeVerified','projectBranchOnly','reversible','businessChange','sharedCore','securityChange','dataMigration','productionChange','irreversible'];
const outcome=(status,reason)=>({status,reason});
const categories=new Set(['duplication','maintainability','performance','testability','technical_debt']);
export function classifyRefactor(candidate={}){
 if(!candidate||!categories.has(candidate.category)||!fields.every(k=>typeof candidate[k]==='boolean')||!count(candidate.costCents))return outcome('blocked','UNKNOWN_RISK');
 if(candidate.sharedCore||candidate.irreversible)return outcome('blocked','CENTRAL_ONLY');
 if(!candidate.scopeVerified||!candidate.reversible||!candidate.projectBranchOnly)return outcome('blocked','ISOLATION_OR_RECOVERY_MISSING');
 if(candidate.businessChange||candidate.securityChange||candidate.dataMigration||candidate.productionChange||candidate.costCents>0)return outcome('review_required','IMPACT_OR_COST');
 return outcome('autonomous_proposal','REVERSIBLE_TECHNICAL_ONLY');
}
const eventRules=Object.freeze({
 baseline:['planned','eclaireur','test','test:execute','test'],
 propose:['baseline_verified','architecte','refactor','code:propose','propose_fix'],
 regression:['proposal_ready','eclaireur','test','test:execute','test'],
 qualify:['tested','sentinelle','qualify','qualification:decide','qualify']
});
const reportOk=(p,commit)=>p&&p.commit===commit&&hash(p.reportHash)&&hash(p.suiteHash)&&count(p.passed)&&p.passed>0&&p.failed===0&&p.skipped===0;
export function createRefactorCampaign({tenantId,projectId,runId,baseCommit,candidate,roles,registry,resolveGrant,clock=Date.now}={}){
 if(![tenantId,projectId,runId].every(identifier)||!sha(baseCommit)||!roles||!['architecte','eclaireur','sentinelle'].every(k=>identifier(roles[k]))||new Set([roles.architecte,roles.eclaireur,roles.sentinelle]).size!==3||typeof registry?.can!=='function'||typeof resolveGrant!=='function'||typeof clock!=='function')throw Error('Configuration de campagne invalide.');
 const subjects={architecte:roles.architecte,eclaireur:roles.eclaireur,sentinelle:roles.sentinelle};
 const decision=classifyRefactor(candidate);
 const branch='refactor/'+projectId+'/'+runId;
 let state=decision.status==='autonomous_proposal'?'planned':decision.status;
 let baseline=null,proposal=null,regression=null;
 const events=[],ids=new Set();
 const snapshot=()=>structuredClone({tenantId,projectId,runId,baseCommit,branch,decision,state,baseline,proposal,regression,events,productionAuthorized:false});
 function advance(e){
  if(!e||e.tenantId!==tenantId||e.projectId!==projectId||e.runId!==runId||!identifier(e.eventId)||ids.has(e.eventId))throw Error('Contexte ou événement invalide.');
  const rule=Object.hasOwn(eventRules,e.event)?eventRules[e.event]:null;
  if(!rule||state!==rule[0]||e.actor!==rule[1]||e.subjectId!==subjects[rule[1]]||!registry.can(rule[1],rule[2],rule[3]))throw Error('Transition ou acteur non autorisé.');
  const p=e.evidence;
  let next,reason,record;
  if(e.event==='baseline'){
   if(!reportOk(p,baseCommit)||p.contractsVerified!==true)throw Error('Recette de référence incomplète.');
   record={commit:p.commit,reportHash:p.reportHash,suiteHash:p.suiteHash,passed:p.passed};next='baseline_verified';reason='BASELINE_VERIFIED';
  }else if(e.event==='propose'){
   if(!p||p.baseCommit!==baseCommit||!sha(p.commit)||p.commit===baseCommit||p.branch!==branch||!hash(p.diffHash)||!hash(p.recoveryEvidenceHash)||p.diffVerified!==true||p.recoveryVerified!==true||p.contractsPreserved!==true||p.noExternalActions!==true)throw Error('Proposition ou preuve de restauration invalide.');
   record={commit:p.commit,branch:p.branch,diffHash:p.diffHash,recoveryEvidenceHash:p.recoveryEvidenceHash};next='proposal_ready';reason='ISOLATED_PROPOSAL';
  }else if(e.event==='regression'){
   if(!p||p.commit!==proposal.commit||p.suiteHash!==baseline.suiteHash||!hash(p.reportHash)||p.reportHash===baseline.reportHash||![p.passed,p.failed,p.skipped].every(count)||typeof p.contractsVerified!=='boolean')throw Error('Preuves de recette incohérentes.');
   record={commit:p.commit,reportHash:p.reportHash,suiteHash:p.suiteHash,passed:p.passed,failed:p.failed,skipped:p.skipped,contractsVerified:p.contractsVerified};
   const ok=reportOk(p,proposal.commit)&&p.passed>=baseline.passed&&p.contractsVerified===true;
   next=ok?'tested':'blocked';reason=ok?'NO_REGRESSION_REPORTED':'REGRESSION_OR_COVERAGE_LOSS';
  }else{
   if(!p||p.commit!==proposal.commit||p.testReportHash!==regression.reportHash||!hash(p.decisionHash)||typeof p.approved!=='boolean')throw Error('Qualification non reliée à la recette.');
   record={commit:p.commit,testReportHash:p.testReportHash,decisionHash:p.decisionHash,approved:p.approved};next=p.approved?'qualified_for_review':'rejected';reason=p.approved?'INDEPENDENT_QUALIFICATION':'NO_GO';
  }
  // Existing MAE-006 policy, re-resolved for each event. No deploy grant is accepted or exercised here.
  const nowMs=clock(),scope={tenantId,projectId,subjectId:e.subjectId};
  const grant=resolveGrant({...scope,action:rule[4]});
  const auth=authorize({grant,request:{...scope,action:rule[4],costCents:0,automatic:e.event==='propose',prechecksPassed:true,recoveryVerified:e.event==='propose',authorId:subjects.architecte},nowMs});
  if(!auth.allowed)throw Error('Permission refusée : '+auth.reason);
  if(e.event==='baseline')baseline=record;
  else if(e.event==='propose')proposal=record;
  else if(e.event==='regression')regression=record;
  events.push({eventId:e.eventId,actor:e.actor,subjectId:e.subjectId,event:e.event,from:state,to:next,reason,atMs:nowMs,evidence:record});
  ids.add(e.eventId);state=next;return snapshot();
 }
 return Object.freeze({snapshot,advance});
}
