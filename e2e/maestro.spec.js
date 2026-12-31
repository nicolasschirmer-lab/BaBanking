import {test,expect} from '@playwright/test';
const dashboard=(tenantId,projectId)=>({tenantId,projectId,tasks:[],totalTasks:0,counts:{GO:0,NO_GO:0,UNDETERMINED:0}});
const supervisionStatus=(active=false,telemetryHealthy=true)=>({active,inFlight:false,journalHealthy:true,telemetryHealthy,closed:false,intervalMs:60000});
const anomaly=(tenantId,projectId,{code,status,lifecycle=[]})=>({id:'a',tenantId,projectId,agent:'architecte',category:'execution',code,status,assignee:'architecte',version:lifecycle.length,occurrences:2,firstSeen:'2026-12-31T09:00:00Z',lastSeen:'2026-12-31T10:00:00Z',history:[{runId:'run-1',key:'task-1',at:'2026-12-31T09:00:00Z'},{runId:'run-2',key:'task-1',at:'2026-12-31T10:00:00Z'}],lifecycle});
async function project(page){await page.locator('#name').fill('Projet Maestro');await page.locator('#create').click();await page.locator('#nav').getByRole('button',{name:'Maestro',exact:true}).click();}
test('Maestro requires project and fails closed without identity configuration',async({page})=>{
 await page.goto('/');await page.locator('#nav').getByRole('button',{name:'Maestro',exact:true}).click();
 await expect(page.locator('#panel')).toContainText('Sélectionnez ou créez un projet');
 await project(page);await expect(page.getByRole('button',{name:'Connexion sécurisée'})).toBeDisabled();
 await expect(page.locator('#panel')).toContainText('pas encore configurée');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
test('Maestro simulated identity login refresh logout',async({page})=>{
 await page.addInitScript(()=>{globalThis.maestroIdentityConfig={tenantId:'t',requestIdentity:async()=> 'test-assertion'};});
 await page.route('**/api/maestro/login',r=>r.fulfill({json:{token:'a'.repeat(64),expiresAt:Date.now()+60000}}));
 let reads=0;
 await page.route('**/api/maestro/dashboard?*',r=>{reads++;return r.fulfill({json:dashboard('t',new URL(r.request().url()).searchParams.get('projectId'))});});
 await page.route('**/api/maestro/logout',r=>r.fulfill({json:{ok:true}}));
 await page.goto('/');await project(page);await page.getByRole('button',{name:'Connexion sécurisée'}).click();
 await expect(page.getByRole('heading',{name:'Supervision Maestro',exact:true})).toBeVisible();
 await expect.poll(()=>reads).toBe(1);await page.getByRole('button',{name:'Actualiser',exact:true}).click();await expect.poll(()=>reads).toBe(2);
 await page.getByRole('button',{name:'Se déconnecter'}).click();await expect(page.getByRole('button',{name:'Connexion sécurisée'})).toBeEnabled();
});

test('Maestro anomaly tab filters and displays return-to-diagnosis evidence',async({page})=>{
 await page.addInitScript(()=>{globalThis.maestroIdentityConfig={tenantId:'t',requestIdentity:async()=> 'test-assertion'};});
 await page.route('**/api/maestro/login',r=>r.fulfill({json:{token:'a'.repeat(64),expiresAt:Date.now()+60000}}));
 await page.route('**/api/maestro/dashboard?*',r=>r.fulfill({json:dashboard('t',new URL(r.request().url()).searchParams.get('projectId'))}));
 await page.route('**/api/maestro/anomalies?*',r=>{
 const projectId=new URL(r.request().url()).searchParams.get('projectId');
 return r.fulfill({json:{tenantId:'t',projectId,entries:[anomaly('t',projectId,{code:'UNKNOWN',status:'diagnosing',lifecycle:[{from:'open',to:'diagnosing',actor:'architecte',role:'architecte',action:'diagnose',at:'2026-12-31T10:01:00Z',evidence:'diagnostic-1'},{from:'diagnosing',to:'retesting',actor:'architecte',role:'architecte',action:'repair',at:'2026-12-31T10:02:00Z',evidence:'repair-1'},{from:'retesting',to:'diagnosing',actor:'tester',role:'eclaireur',action:'fail',at:'2026-12-31T10:03:00Z',evidence:'receipt-1'}]})]}});
 });
 await page.goto('/');await project(page);await page.getByRole('button',{name:'Connexion sécurisée'}).click();
 await page.getByRole('button',{name:'Anomalies',exact:true}).click();
 await page.getByRole('button',{name:/UNKNOWN/}).click();
 await expect(page.getByRole('heading',{name:'Cycle de vie de l’anomalie'})).toBeVisible();
 await expect(page.getByRole('button',{name:/Diagnostic et correction/})).toHaveAttribute('aria-current','step');
 await page.getByRole('button',{name:'Recette — Éclaireur',exact:true}).click();
 await expect(page.getByText('Preuve : receipt-1')).toBeVisible();
 await page.getByLabel('Statut',{exact:true}).selectOption('closed');
 await expect(page.getByText('Aucune anomalie correspondant aux filtres.')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});

test('Maestro displays actionable legacy anomaly guidance without horizontal overflow',async({page})=>{
 await page.addInitScript(()=>{globalThis.maestroIdentityConfig={tenantId:'t',requestIdentity:async()=> 'test-assertion'};});
 await page.route('**/api/maestro/login',r=>r.fulfill({json:{token:'a'.repeat(64),expiresAt:Date.now()+60000}}));
 await page.route('**/api/maestro/dashboard?*',r=>r.fulfill({json:dashboard('t',new URL(r.request().url()).searchParams.get('projectId'))}));
 await page.route('**/api/maestro/anomalies?*',r=>{
 const projectId=new URL(r.request().url()).searchParams.get('projectId');
 return r.fulfill({json:{tenantId:'t',projectId,entries:[anomaly('t',projectId,{code:'LEGACY_ATTEMPT_UNVERIFIED',status:'open'})]}});
 });
 await page.goto('/');await project(page);await page.getByRole('button',{name:'Connexion sécurisée'}).click();
 await page.getByRole('button',{name:'Anomalies',exact:true}).click();
 await page.getByRole('button',{name:/Historique d’exécution incomplet/}).click();
 await expect(page.getByText('Maestro bloque la reprise pour éviter une double exécution.',{exact:true})).toBeVisible();
 await expect(page.getByText('Action recommandée : Faire vérifier les preuves d’exécution par Architecte.',{exact:true})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});

test('Maestro Control Center starts and stops with explicit feedback and handles denied control',async({page})=>{
 await page.addInitScript(()=>{globalThis.maestroIdentityConfig={tenantId:'t',requestIdentity:async()=> 'test-assertion'};});
 await page.route('**/api/maestro/login',r=>r.fulfill({json:{token:'a'.repeat(64),expiresAt:Date.now()+60000}}));
 await page.route('**/api/maestro/dashboard?*',r=>r.fulfill({json:dashboard('t',new URL(r.request().url()).searchParams.get('projectId'))}));
 let active=false,deny=false,commands=0;
 await page.route('**/api/maestro/supervision**',r=>{
 const url=new URL(r.request().url()),command=url.pathname.split('/').pop();
 if(command!=='supervision'){
 if(deny)return r.fulfill({status:403,json:{error:'FORBIDDEN'}});
 expect(r.request().method()).toBe('POST');commands++;active=command==='start';
 }
 return r.fulfill({json:{tenantId:'t',projectId:url.searchParams.get('projectId'),changed:true,status:supervisionStatus(active),history:[{at:'2026-12-31T10:00:00Z',state:'completed',processed:3}]}});
 });
 await page.goto('/');await project(page);await page.getByRole('button',{name:'Connexion sécurisée'}).click();
 await page.getByRole('button',{name:'Pilotage',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Maestro Control Center'})).toBeVisible();
 await expect(page.getByText('Surveillance arrêtée',{exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'Arrêter la surveillance'})).toBeDisabled();
 await page.getByRole('button',{name:'Démarrer la surveillance'}).click();
 await expect(page.getByText('Surveillance démarrée.',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Arrêter la surveillance'}).click();
 await expect(page.getByText('Arrêt demandé. Le cycle engagé peut se terminer.',{exact:true})).toBeVisible();
 await expect(page.getByText(/3 anomalies examinées/)).toBeVisible();
 deny=true;await page.getByRole('button',{name:'Démarrer la surveillance'}).click();
 await expect(page.getByText('Vous ne disposez pas des droits de pilotage.',{exact:true})).toBeVisible();
 expect(commands).toBe(2);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});

test('Maestro displays measured agent telemetry and distinguishes missing measurements',async({page})=>{
 await page.addInitScript(()=>{globalThis.maestroIdentityConfig={tenantId:'t',requestIdentity:async()=> 'test-assertion'};});
 await page.route('**/api/maestro/login',r=>r.fulfill({json:{token:'a'.repeat(64),expiresAt:Date.now()+60000}}));
 await page.route('**/api/maestro/dashboard?*',r=>r.fulfill({json:dashboard('t',new URL(r.request().url()).searchParams.get('projectId'))}));
 const names=['architecte','eclaireur','sentinelle','maestro'];
 await page.route('**/api/maestro/supervision?*',r=>r.fulfill({json:{tenantId:'t',projectId:new URL(r.request().url()).searchParams.get('projectId'),status:supervisionStatus(false,false),history:[],agents:names.map(agent=>({agent,configured:agent==='architecte',availability:'unknown',reserved:0,claimed:0,completed:0,lastMissionAt:null})),telemetry:names.map(agent=>({agent,communications:agent==='architecte'?4:0,errors:agent==='architecte'?1:0,meanResponseMs:agent==='architecte'?120:null,communicationSuccessRate:agent==='architecte'?.75:null,lastCommunicationAt:agent==='architecte'?'2026-12-31T10:00:00Z':null}))}}));
 await page.goto('/');await project(page);await page.getByRole('button',{name:'Connexion sécurisée'}).click();await page.getByRole('button',{name:'Pilotage',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Supervision des agents'})).toBeVisible();
 await expect(page.getByText('Réussite des communications : 75.0 %',{exact:true})).toBeVisible();
 await expect(page.getByText('Temps moyen : 120.0 ms',{exact:true})).toBeVisible();
 await expect(page.getByText('Temps moyen : Non mesuré',{exact:true})).toHaveCount(3);
 await expect(page.getByText('Télémétrie dégradée — mesures potentiellement incomplètes.')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});

for(const viewport of [{width:1280,height:800},{width:768,height:1024},{width:390,height:844}])test('Maestro isolated simulated tenant sessions '+viewport.width,async({browser})=>{for(const tenant of ['client-a','client-b']){const context=await browser.newContext({viewport});try{const page=await context.newPage();await page.addInitScript(t=>{globalThis.maestroIdentityConfig={tenantId:t,requestIdentity:async()=> 'test-assertion'};},tenant);await page.route('**/api/maestro/login',r=>r.fulfill({json:{token:(tenant==='client-a'?'a':'b').repeat(64),expiresAt:Date.now()+60000}}));await page.route('**/api/maestro/dashboard?*',r=>r.fulfill({json:dashboard(tenant,new URL(r.request().url()).searchParams.get('projectId'))}));await page.goto('/');await project(page);await page.getByRole('button',{name:'Connexion sécurisée'}).click();await expect(page.getByRole('heading',{name:'Supervision Maestro',exact:true})).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);}finally{await context.close();}}});

// A malformed response must remain fail-closed; never weaken API validation to make E2E pass.
test('Maestro rejects malformed and cross-tenant API data',async({page})=>{
 await page.addInitScript(()=>{globalThis.maestroIdentityConfig={tenantId:'t',requestIdentity:async()=> 'test-assertion'};});
 await page.route('**/api/maestro/login',r=>r.fulfill({json:{token:'a'.repeat(64),expiresAt:Date.now()+60000}}));
 await page.route('**/api/maestro/dashboard?*',r=>r.fulfill({json:{tenantId:'t',projectId:new URL(r.request().url()).searchParams.get('projectId'),tasks:[]}}));
 await page.route('**/api/maestro/anomalies?*',r=>r.fulfill({json:{tenantId:'other',projectId:new URL(r.request().url()).searchParams.get('projectId'),entries:[]}}));
 await page.goto('/');await project(page);await page.getByRole('button',{name:'Connexion sécurisée'}).click();
 await expect(page.getByText('La supervision Maestro est momentanément indisponible.',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Anomalies',exact:true}).click();
 await expect(page.getByText('Le registre des anomalies est momentanément indisponible.',{exact:true})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Cycle de vie de l’anomalie'})).toHaveCount(0);
});
