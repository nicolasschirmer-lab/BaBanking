const rules=Object.freeze({
 diagnose:{agent:'architecte',outcomes:{success:'diagnose'}},
 repair:{agent:'architecte',outcomes:{success:'repair'}},
 retest:{agent:'eclaireur',outcomes:{success:'pass',failure:'fail'}},
 qualify:{agent:'sentinelle',outcomes:{success:'approve',failure:'reject'}},
 close:{agent:'maestro',outcomes:{success:'close'}}
});
export async function reconcileAnomalyEvidence({claim,evidence,verify=()=>false}){
 const block=reason=>({action:'block',reason});
 if(!claim||claim.action!=='claimed'||!Object.hasOwn(rules,claim.operation))return block('INVALID_CLAIM');
 const rule=rules[claim.operation];
 if(claim.agent!==rule.agent||!evidence||!['tenantId','projectId','anomalyId','expectedVersion','operation','agent','idempotencyKey'].every(k=>claim[k]!==undefined&&claim[k]===evidence[k]))return block('EVIDENCE_SCOPE_MISMATCH');
 if(!Object.hasOwn(rule.outcomes,evidence.outcome)||typeof evidence.actor!=='string'||!evidence.actor.trim()||evidence.actor.length>256||typeof evidence.receipt!=='string'||!evidence.receipt.trim()||evidence.receipt.length>2048||typeof evidence.at!=='string'||!Number.isFinite(Date.parse(evidence.at)))return block('INVALID_EVIDENCE');
 const snapshot=Object.freeze({...evidence}),trustedClaim=Object.freeze({...claim});
 try{if(await verify({claim:trustedClaim,evidence:snapshot})!==true)return block('UNVERIFIED_EVIDENCE');}catch{return block('UNVERIFIED_EVIDENCE');}
 return {action:'transition',scope:{tenantId:trustedClaim.tenantId,projectId:trustedClaim.projectId},id:trustedClaim.anomalyId,expectedVersion:trustedClaim.expectedVersion,command:{action:rule.outcomes[snapshot.outcome],actor:snapshot.actor,role:rule.agent,evidence:snapshot.receipt,at:snapshot.at}};
}
