import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
import {realpathSync,statSync} from 'node:fs';
import {isAbsolute} from 'node:path';
const run=promisify(execFile);
export function createProjectCheckHandlers({agent,projects,checks,recordEvidence,authorize=()=>false}){
 const operation={architecte:'diagnose',eclaireur:'retest',sentinelle:'qualify'}[agent];
 if(!operation||typeof recordEvidence!=='function'||typeof authorize!=='function'||!Array.isArray(projects)||!Array.isArray(checks)||!checks.length||checks.length>20)throw Error('INVALID_CHECK_CONFIG');
 const roots=new Map();
 for(const p of projects){if(!isAbsolute(p.root)||typeof p.tenantId!=='string'||typeof p.projectId!=='string')throw Error('INVALID_PROJECT');const root=realpathSync(p.root);if(!statSync(root).isDirectory())throw Error('INVALID_PROJECT');const key=JSON.stringify([p.tenantId,p.projectId]);if(roots.has(key))throw Error('DUPLICATE_PROJECT');roots.set(key,root);}
 const commands=checks.map(c=>{if(typeof c.id!=='string'||!c.id.trim()||!isAbsolute(c.executable)||!Array.isArray(c.args)||c.args.some(a=>typeof a!=='string')||!Number.isSafeInteger(c.timeoutMs)||c.timeoutMs<100||c.timeoutMs>120000)throw Error('INVALID_CHECK');return Object.freeze({...c,args:Object.freeze([...c.args])});});
 return Object.freeze({[operation]:async claim=>{
 if(claim.agent!==agent||claim.operation!==operation||await authorize(claim)!==true)throw Error('FORBIDDEN');
 const root=roots.get(JSON.stringify([claim.tenantId,claim.projectId]));if(!root)throw Error('UNKNOWN_PROJECT');
 const results=[];
 for(const c of commands){if(await authorize(claim)!==true)throw Error('FORBIDDEN');let outcome='success',output;try{const r=await run(c.executable,c.args,{cwd:root,timeout:c.timeoutMs,maxBuffer:262144,windowsHide:true,env:{PATH:process.env.PATH??'',CI:'true'},encoding:'utf8'});output=r.stdout+r.stderr;}catch(e){if(typeof e.code!=='number'||e.killed||e.signal)throw Error('CHECK_EXECUTION_UNCERTAIN');outcome='failure';output=String(e.stdout??'')+String(e.stderr??'');}results.push({id:c.id,outcome,outputHash:createHash('sha256').update(output).digest('hex')});}
 const outcome=results.every(r=>r.outcome==='success')?'success':'failure';
 const receipt=await recordEvidence({claim,results,outcome});if(typeof receipt!=='string'||!receipt.trim())throw Error('EVIDENCE_NOT_RECORDED');return {outcome,receipt};
 }});
}
