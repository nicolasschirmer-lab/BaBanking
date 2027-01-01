const transitions=Object.freeze({
 open:{diagnose:['architecte','diagnosing']},
 diagnosing:{repair:['architecte','retesting']},
 retesting:{pass:['eclaireur','qualifying'],fail:['eclaireur','diagnosing']},
 qualifying:{approve:['sentinelle','qualified'],reject:['sentinelle','diagnosing']},
 qualified:{close:['maestro','closed']}
});
export function transitionAnomaly(entry,{action,actor,role,evidence,at}={}){
 const rule=Object.hasOwn(transitions,entry?.status)?transitions[entry.status]:null;
 const next=rule&&Object.hasOwn(rule,action)?rule[action]:null;
 if(!next)throw Error('INVALID_ANOMALY_TRANSITION');
 if(role!==next[0]||typeof actor!=='string'||!actor.trim()||actor.length>256)throw Error('FORBIDDEN');
 if(typeof evidence!=='string'||!evidence.trim()||evidence.length>2048||typeof at!=='string'||!Number.isFinite(Date.parse(at)))throw Error('INVALID_EVIDENCE');
 const audit=entry.lifecycle??[];
 if(action==='approve'&&audit.some(e=>['repair','pass'].includes(e.action)&&e.actor===actor))throw Error('INDEPENDENCE_REQUIRED');
 return {...entry,status:next[1],assignee:({diagnosing:'architecte',retesting:'eclaireur',qualifying:'sentinelle',qualified:'maestro',closed:null})[next[1]],lifecycle:[...audit,{action,actor,role,evidence,at,from:entry.status,to:next[1]}]};
}
