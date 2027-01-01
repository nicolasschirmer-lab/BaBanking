// PORT-002 — deterministic GitHub source reconciliation. No network, no local workspace access.
import {readFile,writeFile,rename,unlink} from 'node:fs/promises';
import {resolve,dirname,basename} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash,randomUUID} from 'node:crypto';
import {validateRegistry} from '../src/core/portfolio-registry.js';
const GH='https://github.com/nicolasschirmer-lab/BaBanking';
const sha=v=>typeof v==='string'&&/^[0-9a-f]{40}$/.test(v);
const text=(v,max=1000000)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
const date=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
const managed=['ba-banking','maestro','sentinelle','regula','arcana-quiz'];
const issueNumbers=[1,4,5,7,10,11,12,13,14,15];
const optionalIssueNumbers=[29];
const adrs=['docs/architecture/ADR-001-MAESTRO.md','docs/architecture/ADR-002-ATLAS-CONTROL-CENTER.md','docs/architecture/ADR-003-HYBRID-GOVERNANCE.md'];
const blob=(head,path)=>GH+'/blob/'+head+'/'+path;
const issueUrl=n=>GH+'/issues/'+n;
function unique(rows,what){const seen=new Set();for(const x of rows){if(seen.has(x.ref))throw Error('Référence dupliquée : '+what+'/'+x.ref);seen.add(x.ref);}return rows;}
const record=(ref,title,priority,status,source)=>({ref,title:title.trim(),priority,status,source});
function parseRegula(r){
 if(!r||!sha(r.head)||r.path!=='regula/BACKLOG.md'||!text(r.text))throw Error('Source Regula manquante ou invalide');
 const rows=[];
 for(const line of r.text.split(/\r?\n/)){
  if(!/^\|\s*REG-/.test(line))continue;
  const cells=line.split('|').slice(1,-1).map(s=>s.trim());
  if(!/^\|.*\|\s*$/.test(line)||![4,5].includes(cells.length)||!/^REG-\d{3}$/.test(cells[0])||!/^P[0-3]$/.test(cells[1])||cells.some(c=>!c))throw Error('Ligne Regula non reconnue');
  const row=record(cells[0],cells[2],cells[1],cells.at(-1),blob(r.head,r.path));
  if(cells.length===5)row.criteria=cells[3];
  rows.push(row);
 }
 if(!rows.length)throw Error('Backlog Regula vide ou format non reconnu');
 return unique(rows,'Regula');
}
function parseMaestro(m){
 if(!m||!sha(m.head)||!Array.isArray(m.adrs)||m.adrs.length!==adrs.length||!Array.isArray(m.modules)||m.modules.length>250)throw Error('Sources Maestro invalides');
 const found=new Map(),modules=new Map();
 for(const path of adrs){
  const matches=m.adrs.filter(d=>d?.path===path&&text(d.text));if(matches.length!==1)throw Error('ADR absente ou dupliquée : '+path);
  for(const a of matches[0].text.matchAll(/MAE-(\d{3})\s+([^;.\n]+?)(?=;|\.|\n)/g)){
   const ref='MAE-'+a[1];if(found.has(ref))throw Error('Référence Maestro dupliquée : '+ref);
   found.set(ref,record(ref,a[2],null,'À développer (besoin documenté)',blob(m.head,path)));
  }
 }
 if(!found.size)throw Error('Aucun besoin Maestro reconnu');
 const paths=new Set();
 for(const d of m.modules){
  if(!d||!/^docs\/architecture\/MAESTRO-[A-Z-]+\.md$/.test(d.path)||paths.has(d.path)||!text(d.text))throw Error('Documentation Maestro invalide');
  paths.add(d.path);const h=d.text.match(/^# (MAE-\d{3})\s+—\s+([^\r\n]+)/);
  if(!h||modules.has(h[1]))throw Error('En-tête de module absent ou dupliqué');
  modules.set(h[1],record(h[1],found.get(h[1])?.title??h[2],null,'Documentation de prototype présente ; qualification à vérifier',blob(m.head,d.path)));
 }
 if(!modules.size)throw Error('Aucun module Maestro collecté');
 return [...new Set([...found.keys(),...modules.keys()])].sort().map(ref=>modules.get(ref)??found.get(ref));
}
function issueMap(issues){
 if(!Array.isArray(issues)||issues.length<issueNumbers.length||issues.length>issueNumbers.length+optionalIssueNumbers.length)throw Error('Périmètre des tickets incomplet');
 const result=new Map();
 for(const i of issues){
  if(!i||![...issueNumbers,...optionalIssueNumbers].includes(i.number)||result.has(i.number)||!['open','closed'].includes(i.state)||!text(i.title,1000)||!text(i.body))throw Error('Ticket manquant ou invalide');
  result.set(i.number,i);
 }
 if(issueNumbers.some(n=>!result.has(n)))throw Error('Périmètre des tickets incomplet');
 return result;
}
function checklist(i,prefixes){
 const rows=[];
 for(const line of i.body.split(/\r?\n/)){
  const m=line.match(/^\s*-\s+\[([ xX])\]\s+([A-Z][A-Z0-9-]*-\d+)(?:\s+(P[0-3]))?\s*:?\s+(.+)$/);
  if(!m||!prefixes.some(p=>m[2].startsWith(p+'-')))continue;
  const status=m[1].toLowerCase()==='x'?'Coché dans le ticket (qualification non déduite)':i.state==='closed'?'Non coché dans un ticket clos':'Ouvert dans le ticket';
  rows.push(record(m[2],m[4],m[3]??null,status,issueUrl(i.number)));
 }
 if(!rows.length)throw Error('Checklist non reconnue : #'+i.number);
 return unique(rows,'ticket '+i.number);
}
function single(i,ref,priority=null){return record(ref,i.title,priority,i.state==='open'?'Ticket ouvert':'Ticket clos (qualification non déduite)',issueUrl(i.number));}
export function collectCandidates(bundle){
 if(!bundle||bundle.schemaVersion!==1||!date(bundle.observedOn))throw Error('Relevé de sources invalide');
 const i=issueMap(bundle.issues),ba=[...checklist(i.get(10),['ANO','EVO']),...checklist(i.get(11),['UX']),...[1,12,13,14,15].map(n=>single(i.get(n),n===15?'UX-009':'BA-GH-'+String(n).padStart(3,'0'),n===12?'P1':[13,14].includes(n)?'P2':null))];
 const snt=[...checklist(i.get(5),['SNT']),...checklist(i.get(7),['AUD'])];
 // Stable local alias for the explicitly unnumbered action in issue #7.
 const action=i.get(7).body.split(/\r?\n/).find(l=>/^\s*-\s+\[[ xX]\]\s+Intégrer le portefeuille dans l.interface BA Banking Assistant\.?\s*$/i.test(l));
 if(action)snt.push(record('AUD-PORTFOLIO',action.replace(/^\s*-\s+\[[ xX]\]\s+/,'').trim(),null,action.includes('[x]')||action.includes('[X]')?'Coché dans le ticket (qualification non déduite)':i.get(7).state==='closed'?'Non coché dans un ticket clos':'Ouvert dans le ticket',issueUrl(7)));
 return new Map([['ba-banking',unique(ba,'BA')],['maestro',[...parseMaestro(bundle.maestro),...(i.has(29)?[single(i.get(29),'ANO-MAE-BLOCK-001','P1')]:[])]],['sentinelle',unique(snt,'Sentinelle')],['regula',parseRegula(bundle.regula)],['arcana-quiz',checklist(i.get(4),['QUIZ-QR','BA-QUIZ'])]]);
}
const canonical=v=>JSON.stringify(v,(_k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
export function reconcileRegistry(previous,bundle){
 validateRegistry(previous);
 if(!date(previous.observedOn)||bundle?.observedOn<previous.observedOn)throw Error('Date de relevé antérieure au registre');
 const candidates=collectCandidates(bundle),next=structuredClone(previous),report={added:[],updated:[],missing:[],restored:[],unchanged:0,unmanaged:[]};
 for(const id of managed)if(!next.projects.some(p=>p.id===id))throw Error('Projet géré absent du registre : '+id);
 for(const p of next.projects){
  if(!candidates.has(p.id)){report.unmanaged.push(p.id);continue;}
  const incoming=new Map(candidates.get(p.id).map(x=>[x.ref,x])),old=new Map(p.items.map(x=>[x.ref,x])),rows=[];
  for(const entry of p.items){
   const fresh=incoming.get(entry.ref);const key=p.id+'/'+entry.ref;
   if(!fresh){
    if(entry.ref==='ANO-MAE-BLOCK-001'&&p.id==='maestro'&&!bundle.issues.some(i=>i.number===29)){rows.push(entry);report.unchanged++;continue;}
    // Retain every reference and its last factual status; never silently delete.
    const last=entry.lastSourceStatus??entry.status;
    rows.push({...entry,status:'Absent du dernier relevé — dernier état : '+last.slice(0,240),sourceMissing:true,lastSourceStatus:last});
    report.missing.push(key);continue;
   }
   const merged={...fresh};
   if(p.id==='maestro'&&entry.ref==='ANO-MAE-BLOCK-001'&&entry.evidence){merged.evidence=entry.evidence;merged.auditAcceptance=entry.auditAcceptance??'Qualification indépendante restante';}
   for(const field of ['roadmapSprint','roadmapLabel','owner'])if(Object.hasOwn(entry,field))merged[field]=entry[field];
   if(entry.sourceMissing===true)report.restored.push(key);
   else if(canonical(entry)!==canonical(merged))report.updated.push(key);
   else report.unchanged++;
   rows.push(merged);
  }
  for(const fresh of incoming.values())if(!old.has(fresh.ref)){rows.push(fresh);report.added.push(p.id+'/'+fresh.ref);}
  p.items=rows;p.coverage=rows.length?'documented':'to_consolidate';
 }
 const changed=canonical(previous.projects)!==canonical(next.projects);
 if(changed){if(!Number.isSafeInteger(previous.revision+1))throw Error('Révision épuisée');next.revision++;next.observedOn=bundle.observedOn;}
 validateRegistry(next);
 return {registry:next,report:{status:changed?'CHANGED':'UNCHANGED',checkedOn:bundle.observedOn,revision:next.revision,projects:next.projects.length,items:next.projects.reduce((n,p)=>n+p.items.length,0),sourceHeads:{regula:bundle.regula.head,maestro:bundle.maestro.head},...report}};
}
export function readRegistryModule(source){
 const m=source.match(/^\/\/[^\r\n]*\r?\nexport const portfolioRegistry = (\{[\s\S]*\});\s*$/);
 if(!m)throw Error('Format registre non reconnu (JSON littéral uniquement)');
 return validateRegistry(JSON.parse(m[1]));
}
export function writeRegistryModule(registry){
 validateRegistry(registry);return '// Instantané versionné des sources publiques ; aucune donnée métier privée.\nexport const portfolioRegistry = '+JSON.stringify(registry,null,2)+';\n';
}
async function boundedRead(path){const b=await readFile(path);if(b.length>8000000)throw Error('Fichier trop volumineux');return b.toString('utf8');}
async function cli(args){
 if(args.length!==6||args[0]!=='--registry'||args[2]!=='--bundle'||args[4]!=='--output')throw Error('Usage: node scripts/portfolio-sync.mjs --registry <fichier> --bundle <json> --output <nouveau fichier>');
 const [registryPath,bundlePath,out]=[args[1],args[3],args[5]].map(x=>resolve(x));
 if(new Set([registryPath,bundlePath,out]).size!==3)throw Error('Entrées et sortie doivent être distinctes');
 const original=await boundedRead(registryPath),bundleText=await boundedRead(bundlePath);
 const result=reconcileRegistry(readRegistryModule(original),JSON.parse(bundleText));
 const rendered=writeRegistryModule(result.registry);
 const tmp=resolve(dirname(out),'.'+basename(out)+'.'+randomUUID()+'.tmp');
 try{await writeFile(tmp,rendered,{flag:'wx',mode:0o600});await rename(tmp,out);}catch(e){try{await unlink(tmp);}catch{}throw e;}
 console.log(JSON.stringify({...result.report,sourceBundleSha256:createHash('sha256').update(bundleText).digest('hex'),registrySha256:createHash('sha256').update(rendered).digest('hex')},null,2));
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url)cli(process.argv.slice(2)).catch(e=>{console.error('Synchronisation refusée : '+e.message);process.exitCode=1;});
