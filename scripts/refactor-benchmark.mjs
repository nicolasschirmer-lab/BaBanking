// Reproducible, synthetic microbenchmark; no external effects.
// node scripts/refactor-benchmark.mjs maestro|portfolio <baseline-checkout> <candidate-checkout>
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {performance} from 'node:perf_hooks';
const [kind,base,candidate]=process.argv.slice(2);
if(!['maestro','portfolio'].includes(kind)||!base||!candidate)throw Error('Usage: maestro|portfolio <baseline-checkout> <candidate-checkout>');
const load=(root,file)=>import(pathToFileURL(resolve(root,'src/core',file)).href);
const median=xs=>[...xs].sort((a,b)=>a-b)[Math.floor(xs.length/2)];
function measure(label,size,oldRun,newRun){
 assert.deepEqual(newRun(),oldRun()); // Same outcome before measuring.
 for(let i=0;i<2;i++){oldRun();newRun();}
 const times={before:[],after:[]};
 for(let i=0;i<7;i++){
  const order=i%2?[['after',newRun],['before',oldRun]]:[['before',oldRun],['after',newRun]];
  for(const [k,f] of order){const t=performance.now();f();times[k].push(performance.now()-t);}
 }
 const a=median(times.before),b=median(times.after);
 return {label,size,rounds:7,medianBeforeMs:+a.toFixed(3),medianAfterMs:+b.toFixed(3),speedup:+(a/b).toFixed(2),samplesMs:Object.fromEntries(Object.entries(times).map(([k,v])=>[k,v.map(x=>+x.toFixed(3))]))};
}
const results=[];
if(kind==='maestro'){
 const [before,after]=await Promise.all([load(base,'maestro-rollout.js'),load(candidate,'maestro-rollout.js')]);
 const n=10000,tenantId='bench',release={id:'R',version:'2',fromVersions:['1'],platforms:['web'],signatureVerified:true,qualified:true};
 const installations=Array.from({length:n},(_,i)=>({id:'i'+i,tenantId,version:'1',platform:'web',authorized:true,recoveryVerified:true}));
 const outcomes=installations.slice(0,-1).map(i=>({tenantId,releaseId:release.id,installationId:i.id,status:'passed'}));
 const input={tenantId,release,installations,pilotId:'i0',results:outcomes};
 results.push(measure('Planification du déploiement',{installations:n,resultats:n-1},()=>before.planRollout(input),()=>after.planRollout(input)));
}else{
 const [oldQ,newQ,oldP,newP]=await Promise.all(['quality-records.js','portfolio-registry.js'].flatMap(file=>[load(base,file),load(candidate,file)]));
 const n=3000,projectId='local',revision=1,date='2026-12-31T00:00:00Z',campaigns=[];
 for(let i=0;i<n;i++){
  const id='doc'+i;
  campaigns.push({id,projectId,kind:'documentaire',revision,date,cases:[{id:'C',status:'passed',expected:true,actual:true}]});
  campaigns.push({id:'orchestration'+i,projectId,kind:'orchestration',revision,date,cases:[{id:'ETAPE-DOC',status:'passed',expected:true,actual:{campaignId:id,total:1,passed:1,revision}}]});
 }
 const p={id:projectId,name:'P',backlog:[],qualityRevision:revision,anomalies:[],campaigns};
 results.push(measure('Contrôle de l’historique qualité',{campaigns:campaigns.length,orchestrations:n},()=>oldQ.normalizeQuality(p),()=>newQ.normalizeQuality(p)));
 const count=30,per=1500,source='https://github.com/nicolasschirmer-lab/BaBanking/issues/1';
 const registry={schemaVersion:1,revision:1,observedOn:'2026-12-31',projects:Array.from({length:count},(_,i)=>({id:'p'+i,name:'Projet '+i,coverage:'documented',source,items:Array.from({length:per},(_,j)=>({ref:'P-'+j,title:'Exigence '+j,priority:'P1',status:'À faire',source}))}))};
 const db={projects:[{id:'local',name:'Projet 0',docs:{},backlog:[],qualityRevision:0,anomalies:[],campaigns:[]}],active:null};
 results.push(measure('Rattachement d’un projet',{projects:count,items:count*per},()=>oldP.associateProject(db,registry,'p0','local'),()=>newP.associateProject(db,registry,'p0','local')));
}
console.log(JSON.stringify({kind,node:process.version,platform:process.platform,arch:process.arch,results},null,2));
