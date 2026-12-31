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
