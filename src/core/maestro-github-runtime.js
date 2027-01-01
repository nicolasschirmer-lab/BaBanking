import {createGithubClient} from './maestro-github-client.js';
import {createGithubSource} from './maestro-github-source.js';
import {createGithubCollector} from './maestro-github-collector.js';
import {createGithubArchiveReader} from './maestro-github-archive.js';
import {decodeReceiptZip} from './maestro-zip-decoder.js';
import {createGithubTransport} from './maestro-github-transport.js';
export function createGithubRuntime({token,repository,ref,fetchImpl=fetch,resolveExpectedCommit}){
 if(typeof resolveExpectedCommit!=='function')throw Error('MISSING_EXPECTED_COMMIT_RESOLVER');
 const workflows=Object.freeze({architecte:'maestro-architecte.yml',eclaireur:'maestro-eclaireur.yml',sentinelle:'maestro-sentinelle.yml'});
 const readArchive=createGithubArchiveReader({token,repository,fetchImpl,decodeZip:decodeReceiptZip});
 const source=createGithubSource({token,repository,fetchImpl,readArchive});
 const collector=createGithubCollector({source});
 const client=createGithubClient({token,repository,ref,workflows:Object.values(workflows),fetchImpl,lookupReceipt:async target=>{
  const commit=await resolveExpectedCommit(target.task);
  if(!/^[a-f0-9]{40}$/.test(commit??''))throw Error('MISSING_EXPECTED_COMMIT');
  return collector.collect({task:target.task,expected:{repository,ref,workflowPath:'.github/workflows/'+target.workflow,commit}});
 }});
 const transport=createGithubTransport({client,repository,ref,workflows});
 return Object.freeze({requiresExpectedCommit:true,lookup:transport.lookup,async submit(scope){
  const commit=await resolveExpectedCommit(scope);
  if(!/^[a-f0-9]{40}$/.test(commit??''))throw Error('MISSING_EXPECTED_COMMIT');
  return transport.submit({...scope,expectedCommit:commit});
 }});
}
