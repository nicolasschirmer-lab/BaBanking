// Real, read-only HTTP qualification, using ephemeral credentials from the environment.
import assert from 'node:assert/strict';
import {createServiceClient} from './portfolio-service-client.mjs';
const {PORTFOLIO_ORIGIN:origin,PORTFOLIO_WORKSPACE:workspaceId}=process.env;
let reference=null;const results=[];
for(const client of ['ba','maestro','atlas']){
 const a=createServiceClient({client,workspaceId,origin,token:process.env['PORTFOLIO_TOKEN_'+client.toUpperCase()]});
 const first=await a.getPortfolio();
 const second=await a.getPortfolio({etag:first.etag,cached:first.envelope});
 assert.equal(second.status,'not_modified');assert.deepEqual(first.registry,second.registry);
 if(reference)assert.deepEqual(first.envelope,reference);else reference=first.envelope;
 results.push({client,revision:first.registry.revision,projects:first.registry.projects.length,items:first.registry.projects.reduce((n,p)=>n+p.items.length,0),revalidation:second.status});
}
console.log(JSON.stringify(results));
