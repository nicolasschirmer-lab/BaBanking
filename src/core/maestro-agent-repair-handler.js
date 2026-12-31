export function createRepairHandler({authorize=()=>false,workspace,propose,verify,recordEvidence}){
 if(!workspace||!['open','snapshot','apply','diff','discard','seal'].every(k=>typeof workspace[k]==='function')||![authorize,propose,verify,recordEvidence].every(f=>typeof f==='function'))throw Error('INVALID_REPAIR_CONFIG');
 return async claim=>{
 if(claim?.agent!=='architecte'||claim.operation!=='repair'||await authorize(claim)!==true)throw Error('FORBIDDEN');
 const session=await workspace.open(claim);
 let sealed=false;
 try{
 if(!session||session.isolated!==true||typeof session.ref!=='string'||!session.ref.startsWith('feature/')||typeof session.baseCommit!=='string'||!/^[a-f0-9]{40}$/.test(session.baseCommit))throw Error('UNSAFE_WORKSPACE');
 const before=await workspace.snapshot(session);
 const patch=await propose({claim,session,before});
 if(typeof patch!=='string'||!patch.trim()||Buffer.byteLength(patch)>262144)throw Error('INVALID_PATCH');
 if(await authorize(claim)!==true)throw Error('FORBIDDEN');
 await workspace.apply(session,patch);
 const diff=await workspace.diff(session,before);
 if(!diff||diff.allowed!==true||!Array.isArray(diff.files)||!diff.files.length||diff.files.length>50)throw Error('UNSAFE_DIFF');
 const result=await verify({claim,session,before,diff});
 if(result?.passed!==true)throw Error('REPAIR_CHECK_FAILED');
 if(await authorize(claim)!==true)throw Error('FORBIDDEN');
 const candidate=await workspace.seal(session);
 if(!candidate||typeof candidate.commit!=='string'||!/^[a-f0-9]{40}$/.test(candidate.commit))throw Error('INVALID_CANDIDATE');
 const receipt=await recordEvidence({claim,baseCommit:session.baseCommit,candidateCommit:candidate.commit,files:diff.files,verification:result});
 if(typeof receipt!=='string'||!receipt.trim())throw Error('EVIDENCE_NOT_RECORDED');
 sealed=true;return {outcome:'success',receipt};
 }finally{if(!sealed)await workspace.discard(session);}
 };
}
