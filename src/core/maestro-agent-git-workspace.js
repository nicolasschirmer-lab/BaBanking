import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync,realpathSync} from 'node:fs';
import {join,isAbsolute} from 'node:path';
import {tmpdir} from 'node:os';
export function createGitRepairWorkspace({repository,baseCommit,allowedFiles,authorize=()=>false}){
 if(!isAbsolute(repository)||!/^[a-f0-9]{40}$/.test(baseCommit)||!Array.isArray(allowedFiles)||!allowedFiles.length||allowedFiles.some(p=>typeof p!=='string'||!/^src\/[A-Za-z0-9_./-]+$/.test(p)||p.split('/').some(s=>s==='..'||s==='.'||!s)))throw Error('INVALID_WORKSPACE_CONFIG');
 const source=realpathSync(repository),allowed=new Set(allowedFiles),sessions=new Map();
 const git=(cwd,args,input)=>execFileSync('git',['-c','core.hooksPath=/dev/null','-c','protocol.file.allow=always',...args],{cwd,input,encoding:'utf8',timeout:30000,maxBuffer:1048576,env:{PATH:process.env.PATH??'',HOME:tmpdir(),GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:'/dev/null',GIT_TERMINAL_PROMPT:'0'}});
 function get(s){const p=sessions.get(s);if(!p)throw Error('INVALID_SESSION');return p;}
 function changes(p){return git(p,['diff','--name-only','-z','HEAD','--']).split('\0').filter(Boolean);}
 function safe(p){const files=changes(p);const untracked=git(p,['ls-files','--others','--exclude-standard','-z']);const summary=git(p,['diff','--summary','HEAD','--']);return {files,allowed:files.length>0&&files.every(f=>allowed.has(f))&&!untracked&&!summary.trim()};}
 return Object.freeze({
 open(claim){if(authorize(claim)!==true)throw Error('FORBIDDEN');const dir=mkdtempSync(join(tmpdir(),'maestro-repair-')),p=join(dir,'repo');try{git(dir,['clone','--no-local','--no-checkout','--',source,p]);git(p,['checkout','--detach',baseCommit]);git(p,['remote','remove','origin']);const ref='feature/maestro-repair';git(p,['switch','-c',ref]);const s=Object.freeze({isolated:true,ref,baseCommit,root:p});sessions.set(s,p);return s;}catch(e){rmSync(dir,{recursive:true,force:true});throw e;}},
 snapshot(s){const p=get(s);if(git(p,['status','--porcelain']).trim())throw Error('DIRTY_WORKSPACE');return baseCommit;},
 apply(s,patch){const p=get(s);if(typeof patch!=='string'||Buffer.byteLength(patch)>262144)throw Error('INVALID_PATCH');git(p,['apply','--check','--whitespace=error','-'],patch);git(p,['apply','--whitespace=error','-'],patch);if(!safe(p).allowed)throw Error('UNSAFE_DIFF');},
 diff(s,before){if(before!==baseCommit)throw Error('INVALID_BASE');return safe(get(s));},
 seal(s){const p=get(s),d=safe(p);if(!d.allowed)throw Error('UNSAFE_DIFF');git(p,['add','--',...d.files]);git(p,['-c','user.name=Maestro Architecte','-c','user.email=maestro@localhost','commit','-m','Controlled repair candidate']);return {commit:git(p,['rev-parse','HEAD']).trim(),root:p};},
 discard(s){const p=get(s);sessions.delete(s);rmSync(join(p,'..'),{recursive:true,force:true});}
 });
}
