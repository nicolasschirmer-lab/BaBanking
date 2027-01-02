import test from 'node:test';
import assert from 'node:assert/strict';
import {createPortfolioClient} from '../src/core/portfolio-client.js';
import {portfolioRegistry} from '../data/portfolio-registry.js';
const workspaceId='portefeuille',tag='"'+'a'.repeat(64)+'"';
const body=()=>({schemaVersion:1,workspaceId,revision:portfolioRegistry.revision,observedOn:portfolioRegistry.observedOn,digest:'b'.repeat(64),registry:structuredClone(portfolioRegistry)});
test('adapter returns valid source without mutating data',async()=>{const b=body(),c=createPortfolioClient({workspaceId,request:async r=>{assert.equal(r.path,'/v1/portfolio');return {status:200,body:b,etag:tag};}});const result=await c.getPortfolio();result.registry.projects[0].name='changed';assert.notEqual(b.registry.projects[0].name,'changed');});
test('304 requires same ETag and validated cache',async()=>{const c=createPortfolioClient({workspaceId,request:async r=>{assert.equal(r.headers['If-None-Match'],tag);return {status:304,etag:tag};}});assert.equal((await c.getPortfolio({etag:tag,cached:body()})).status,'not_modified');await assert.rejects(()=>c.getPortfolio({etag:tag}));await assert.rejects(()=>c.getPortfolio({etag:tag,cached:{...body(),workspaceId:'other'}}));});
test('reject scope, revision mismatches and invalid envelope',async()=>{for(const patch of [{workspaceId:'other'},{digest:'bad'},{revision:0},{observedOn:'2020-01-01'}]){const c=createPortfolioClient({workspaceId,request:async()=>({status:200,body:{...body(),...patch},etag:tag})});await assert.rejects(()=>c.getPortfolio());}});
test('reject same revision with changed digest or older source',async()=>{const old=body();old.registry.revision++;old.revision++;for(const cached of [old,{...body(),digest:'c'.repeat(64)}]){const c=createPortfolioClient({workspaceId,request:async()=>({status:200,body:body(),etag:tag})});await assert.rejects(()=>c.getPortfolio({cached}));}});
test('no fallback to an invented good result on unauthorized or unavailable API',async()=>{for(const status of [401,403,404,500]){const c=createPortfolioClient({workspaceId,request:async()=>({status})});await assert.rejects(()=>c.getPortfolio());}});
const baselineBody=()=>{
 const b=body(),anchor=b.revision;b.sourceCommit='a'.repeat(40);
 b.baseline={mode:'BASELINE_DISCONTINUOUS',anchorRevision:anchor,anchorSourceCommit:b.sourceCommit,anchorBlobSha:'c'.repeat(40),archivedThroughRevision:anchor-1,archivedSnapshotCount:anchor+6,verifiedHistoricalPrefix:10,firstBlockingRevision:11,historyAuditSha256:'d'.repeat(64),decisionRef:'https://github.com/nicolasschirmer-lab/BaBanking/issues/33'};
 return b;
};
test('baseline distincte: opt-in strict, métadonnées conservées',async()=>{
 const b=baselineBody(),req=async()=>({status:200,body:b,etag:tag});
 await assert.rejects(()=>createPortfolioClient({workspaceId,request:req}).getPortfolio());
 const r=await createPortfolioClient({workspaceId,baselineAnchor:b.revision,request:req}).getPortfolio();
 assert.equal(r.envelope.baseline.mode,'BASELINE_DISCONTINUOUS');
 assert.equal(r.envelope.baseline.firstBlockingRevision,11);
});
test('baseline manquante ou ancrage incorrect refusés',async()=>{
 const b=baselineBody();
 for(const x of [body(),{...b,baseline:{...b.baseline,anchorSourceCommit:'f'.repeat(40)}}]){
  const c=createPortfolioClient({workspaceId,baselineAnchor:b.revision,request:async()=>({status:200,body:x,etag:tag})});
  await assert.rejects(()=>c.getPortfolio());
 }
});
test('baseline inchangée exigée au fil des révisions',async()=>{
 const old=baselineBody(),b=structuredClone(old);b.revision++;b.registry.revision++;b.baseline.historyAuditSha256='f'.repeat(64);
 const c=createPortfolioClient({workspaceId,baselineAnchor:old.revision,request:async()=>({status:200,body:b,etag:tag})});
 await assert.rejects(()=>c.getPortfolio({cached:old}));
});
