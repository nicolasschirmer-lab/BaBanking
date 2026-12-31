import {test} from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {request} from 'node:https';
import {createAgentServer} from '../src/core/maestro-agent-server.js';
import {createEvidenceVerifier} from '../src/core/maestro-agent-evidence-signature.js';
test('local HTTPS mission server authenticates, executes once and returns signed durable evidence',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-agent-server-'));let runtime;
 try{
 const keyPath=join(dir,'tls.key'),certPath=join(dir,'tls.crt');
 execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',keyPath,'-out',certPath,'-days','1','-subj','/CN=localhost','-addext','subjectAltName=DNS:localhost'],{stdio:'ignore'});
 const tls={key:readFileSync(keyPath),cert:readFileSync(certPath)},pair=generateKeyPairSync('ed25519'),privateKey=pair.privateKey.export({format:'pem',type:'pkcs8'}),publicKey=pair.publicKey.export({format:'pem',type:'spki'}),token='a'.repeat(64);
 let calls=0;
 const config={filename:join(dir,'missions.db'),agent:'architecte',actor:'architecte-test',token,tls,privateKey,authorize:()=>true,handlers:{diagnose:async()=>{calls++;return {outcome:'success',receipt:'test-proof'};}}};
 const claim={action:'claimed',agent:'architecte',tenantId:'t',projectId:'p',anomalyId:'a',expectedVersion:0,operation:'diagnose',idempotencyKey:JSON.stringify(['t','p','a',0,'diagnose'])};
 async function start(){runtime=createAgentServer(config);await new Promise((resolve,reject)=>{runtime.server.once('error',reject);runtime.server.listen(0,'127.0.0.1',resolve);});}
 function post(path,body=claim,credential=token){return new Promise((resolve,reject)=>{const req=request({hostname:'127.0.0.1',servername:'localhost',port:runtime.server.address().port,path,method:'POST',ca:tls.cert,headers:{Authorization:'Bearer '+credential,'Content-Type':'application/json'}},res=>{let data='';res.on('data',c=>data+=c);res.on('end',()=>resolve({status:res.statusCode,body:data?JSON.parse(data):null}));});req.on('error',reject);req.end(JSON.stringify(body));});}
 await start();assert.equal((await post('/submit',claim,'wrong')).status,401);assert.equal((await post('/submit',{...claim,projectId:'foreign'})).status,400);
 assert.equal((await post('/submit')).status,202);assert.equal((await post('/submit')).status,202);
 let result;for(let i=0;i<100;i++){result=await post('/lookup');if(result.status===200)break;await new Promise(r=>setTimeout(r,10));}
 assert.equal(result.status,200);assert.equal(calls,1);assert.equal(createEvidenceVerifier({publicKeys:{architecte:publicKey}})(result.body),true);
 await runtime.close();runtime=null;await start();assert.equal((await post('/submit')).status,202);assert.equal((await post('/lookup')).body.receipt,'test-proof');assert.equal(calls,1);
 }finally{if(runtime)await runtime.close();rmSync(dir,{recursive:true,force:true});}
});

import {openAnomalyStore} from '../src/core/maestro-anomaly-store.js';
import {createAnomalyRuntime} from '../src/core/maestro-anomaly-runtime.js';
test('Maestro drives four local TLS agents through signed anomaly lifecycle',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'maestro-multi-agent-')),servers=[],scope={tenantId:'t',projectId:'p'},filename=join(dir,'maestro.db');let runtime,store,timer;
 try{
 const keyPath=join(dir,'tls.key'),certPath=join(dir,'tls.crt');
 execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',keyPath,'-out',certPath,'-days','1','-subj','/CN=localhost','-addext','subjectAltName=DNS:localhost'],{stdio:'ignore'});
 const tls={key:readFileSync(keyPath),cert:readFileSync(certPath)},publicKeys={},agentConfig={},calls=[];
 for(const [agent,ops] of Object.entries({architecte:['diagnose','repair'],eclaireur:['retest'],sentinelle:['qualify'],maestro:['close']})){
 const pair=generateKeyPairSync('ed25519'),token=agent.padEnd(64,'x');publicKeys[agent]=pair.publicKey.export({format:'pem',type:'spki'});
 const server=createAgentServer({filename:join(dir,agent+'.db'),agent,actor:agent+'-test',token,tls,privateKey:pair.privateKey.export({format:'pem',type:'pkcs8'}),authorize:()=>true,handlers:Object.fromEntries(ops.map(op=>[op,async c=>{calls.push(op);return {outcome:'success',receipt:'proof-'+c.expectedVersion};}]))});servers.push(server);
 await new Promise((resolve,reject)=>{server.server.once('error',reject);server.server.listen(0,'127.0.0.1',resolve);});agentConfig[agent]={baseUrl:'https://localhost:'+server.server.address().port,token};
 }
 const verify=createEvidenceVerifier({publicKeys}),verified=new Set();
 const fetchImpl=(url,options)=>new Promise((resolve,reject)=>{const req=request({hostname:'127.0.0.1',servername:'localhost',port:url.port,path:url.pathname,method:options.method,ca:tls.cert,headers:options.headers,signal:options.signal},res=>{const chunks=[];res.on('data',c=>chunks.push(c));res.on('end',()=>resolve(new Response([202,204].includes(res.statusCode)?null:Buffer.concat(chunks),{status:res.statusCode})));});req.on('error',reject);req.end(options.body);});
 store=openAnomalyStore({filename});store.record({...scope,runId:'r',key:'k',agent:'architecte',code:'SUBMISSION_UNCERTAIN'},'2026-12-31T10:00:00Z');
 runtime=createAnomalyRuntime({filename,scope,agentConfig,fetchImpl,authorize:()=>true,verify:({evidence})=>{if(!verify(evidence))return false;verified.add(evidence.receipt);return true;},verifyCompletion:({command})=>verified.has(command.evidence),schedule:fn=>{timer=fn;return 1},cancel:()=>{timer=null}});
 runtime.start();
 for(let i=0;i<30&&store.list(scope)[0].status!=='closed';i++){const fn=timer;timer=null;fn();for(let j=0;j<500&&runtime.status().inFlight;j++)await new Promise(r=>setTimeout(r,5));assert.equal(runtime.status().inFlight,false);}
 assert.equal(store.list(scope)[0].status,'closed');assert.deepEqual(calls,['diagnose','repair','retest','qualify','close']);assert.equal(verified.size,5);
 }finally{if(runtime){runtime.stop();runtime.close();}for(const server of servers)await server.close();store?.close();rmSync(dir,{recursive:true,force:true});}
});
