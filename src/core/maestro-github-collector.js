import {validateGithubReceipt} from './maestro-github-receipt.js';
// Source must authenticate GitHub metadata and bind downloaded artifacts to run IDs.
export function createGithubCollector({source,maxRuns=100}){
 if(typeof source?.listRuns!=='function'||typeof source?.readReceipt!=='function'||!Number.isInteger(maxRuns)||maxRuns<1||maxRuns>100)throw Error('INVALID_COLLECTOR');
 return Object.freeze({async collect({task,expected}){
  const result=await source.listRuns(expected);
  if(!result||result.complete!==true||!Array.isArray(result.runs)||result.runs.length>maxRuns)throw Error('INCOMPLETE_RUN_SEARCH');
  const matches=[];
  const seen=new Set();
  for(const run of result.runs){
   if(run?.head_sha!==expected.commit||run.head_branch!==expected.ref||run.path!==expected.workflowPath||run.event!=='workflow_dispatch'||run.status!=='completed')continue;
   if(seen.has(run.id))throw Error('DUPLICATE_RUN_METADATA');
   seen.add(run.id);
   const artifact=await source.readReceipt({repository:expected.repository,runId:run.id});
   if(!artifact)continue;
   const receipt=validateGithubReceipt({task,expected,run,artifact});
   if(receipt)matches.push(receipt);
  }
  if(matches.length>1)throw Error('AMBIGUOUS_RECEIPTS');
  return matches[0]??null;
 }});
}
