import {test,expect} from '@playwright/test';
const create=async(page,name)=>{await page.locator('#name').fill(name);await page.locator('#create').click()};
const open=page=>page.locator('#nav').getByRole('button',{name:'Sentinelle',exact:true}).click();
const add=async(page)=>{const f=page.locator('#panel form').first();await f.locator('[name=ref]').fill('R-1');await f.locator('[name=title]').fill('Exigence R');await f.locator('[name=criteria]').fill('Contrôle attendu');await f.getByRole('button',{name:'Ajouter l’exigence'}).click()};
async function result(page,status,evidence){const f=page.locator('form[data-ref="R-1"]');await f.locator('[name=status]').selectOption('Terminé');await f.locator('[name=testStatus]').selectOption(status);await f.locator('[name=evidence]').fill(evidence);await f.getByRole('button',{name:'Enregistrer le résultat'}).click()}
test('Anomalie automatique, correction, rejeu, clôture, campagne et requalification',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('/');await create(page,'A');await open(page);await add(page);await result(page,'Échec','KO');
 const a=page.locator('[data-anomaly="AUTO-R-1"]');await expect(a).toContainText('Ouverte');await a.locator('[name=correction]').fill('Correctif');await a.getByRole('button',{name:'Marquer corrigée'}).click();await expect(a).toContainText('À rejouer');
 await a.getByRole('button',{name:'Clôturer après rejeu'}).click();await expect(page.locator('#panel [role=status]')).toContainText('Nouveau résultat réussi');await result(page,'Réussi','PV nouveau');await a.getByRole('button',{name:'Clôturer après rejeu'}).click();await expect(a).toContainText('Clôturée');
 await page.getByRole('button',{name:'Exécuter la campagne documentaire'}).click();await expect(page.locator('[data-campaign=documentaire] summary')).toContainText('5/5');await expect(page.locator('.pilot-dashboard')).toContainText('GO documentaire');
 await result(page,'Échec','KO 2');await expect(a).toContainText('Ouverte');await expect(page.locator('[data-campaign=documentaire] summary')).toContainText('historique / à rejouer');await expect(page.locator('.pilot-dashboard')).toContainText('NO GO');expect(errors).toEqual([]);
});
test('Campagne Frottement avec 20 preuves et persistance isolée',async({page})=>{
 await page.goto('/');await create(page,'Banque A');await open(page);await add(page);await page.getByRole('button',{name:'Exécuter les simulations Frottement'}).click();await expect(page.locator('[data-campaign=frottement] summary')).toContainText('20/20');await expect(page.locator('.pilot-dashboard')).toContainText('NO GO');
 await create(page,'Autre B');await expect(page.locator('[data-campaign]')).toHaveCount(0);await page.getByRole('button',{name:'Ouvrir Banque A'}).click();await expect(page.locator('[data-campaign=frottement] summary')).toContainText('20/20');await page.reload();await open(page);await expect(page.locator('[data-campaign=frottement] summary')).toContainText('20/20');
});
test('Déclaration manuelle et absence de débordement',async({page})=>{
 await page.goto('/');await create(page,'A');await open(page);await add(page);await page.locator('[name=anomalyTitle]').fill('Contrôle manuel');await page.getByRole('button',{name:'Déclarer une anomalie'}).click();await expect(page.locator('[data-anomaly]')).toContainText('Contrôle manuel');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
