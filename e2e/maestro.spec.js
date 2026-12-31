import {test,expect} from '@playwright/test';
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
 await page.route('**/api/maestro/dashboard?*',r=>{reads++;return r.fulfill({json:{tenantId:'t',projectId:new URL(r.request().url()).searchParams.get('projectId'),tasks:[]}});});
 await page.route('**/api/maestro/logout',r=>r.fulfill({json:{ok:true}}));
 await page.goto('/');await project(page);await page.getByRole('button',{name:'Connexion sécurisée'}).click();
 await expect(page.getByRole('heading',{name:'Supervision Maestro',exact:true})).toBeVisible();
 await expect.poll(()=>reads).toBe(1);await page.getByRole('button',{name:'Actualiser',exact:true}).click();await expect.poll(()=>reads).toBe(2);
 await page.getByRole('button',{name:'Se déconnecter'}).click();await expect(page.getByRole('button',{name:'Connexion sécurisée'})).toBeEnabled();
});

test('Maestro anomaly tab filters and displays return-to-diagnosis evidence',async({page})=>{
 await page.addInitScript(()=>{globalThis.maestroIdentityConfig={tenantId:'t',requestIdentity:async()=> 'test-assertion'};});
 await page.route('**/api/maestro/login',r=>r.fulfill({json:{token:'a'.repeat(64),expiresAt:Date.now()+60000}}));
 await page.route('**/api/maestro/dashboard?*',r=>r.fulfill({json:{tenantId:'t',projectId:new URL(r.request().url()).searchParams.get('projectId'),tasks:[]}}));
 await page.route('**/api/maestro/anomalies?*',r=>{
 const projectId=new URL(r.request().url()).searchParams.get('projectId');
 return r.fulfill({json:{tenantId:'t',projectId,entries:[{id:'a',tenantId:'t',projectId,code:'UNKNOWN',status:'diagnosing',assignee:'architecte',occurrences:2,firstSeen:'2026-12-31',lifecycle:[{from:'retesting',to:'diagnosing',actor:'tester',action:'fail',at:'2026-12-31',evidence:'receipt-1'}]}]}});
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
 await page.route('**/api/maestro/dashboard?*',r=>r.fulfill({json:{tenantId:'t',projectId:new URL(r.request().url()).searchParams.get('projectId'),tasks:[]}}));
 await page.route('**/api/maestro/anomalies?*',r=>{
 const projectId=new URL(r.request().url()).searchParams.get('projectId');
 return r.fulfill({json:{tenantId:'t',projectId,entries:[{id:'a',tenantId:'t',projectId,code:'LEGACY_ATTEMPT_UNVERIFIED',status:'open',assignee:'architecte',occurrences:2,firstSeen:'2026-12-31',lifecycle:[]}]}});
 });
 await page.goto('/');await project(page);await page.getByRole('button',{name:'Connexion sécurisée'}).click();
 await page.getByRole('button',{name:'Anomalies',exact:true}).click();
 await page.getByRole('button',{name:/Historique d’exécution incomplet/}).click();
 await expect(page.getByText('Maestro bloque la reprise pour éviter une double exécution.',{exact:true})).toBeVisible();
 await expect(page.getByText('Action recommandée : Faire vérifier les preuves d’exécution par Architecte.',{exact:true})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
