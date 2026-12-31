import {test,expect} from '@playwright/test';
test.beforeEach(async({page})=>{await page.goto('/');});
test('Navigation and project persistence',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.locator('#name').fill('Recette BA');
 await page.locator('#create').click();
 await expect(page.locator('#status')).toContainText('Recette BA');
 for(const name of ['Besoins','Modélisation','Crédit','Affacturage','Recette','Référentiel','Livrables']){
  await page.locator('#nav').getByRole('button',{name,exact:true}).click();
  await expect(page.locator('#panel h2')).toHaveText(name);
 }
 await page.reload();await expect(page.locator('#status')).toContainText('Recette BA');expect(errors).toEqual([]);
});
test('Credit zero rate and invalid capital',async({page})=>{
 await page.locator('#nav').getByRole('button',{name:'Crédit',exact:true}).click();
 for(const [id,value] of Object.entries({cap:'1200',rate:'0',months:'12',fees:'0',ins:'0'}))await page.locator('#'+id).fill(value);
 await page.locator('#calc').click();await expect(page.locator('#out')).toContainText('100.00 €');
 await page.locator('#cap').fill('0');await page.locator('#calc').click();await expect(page.locator('#out')).toHaveText('Simulation impossible : Vérifiez les frais et l’assurance.');
});
test('Factoring calculation',async({page})=>{
 await page.locator('#nav').getByRole('button',{name:'Affacturage',exact:true}).click();
 await page.locator('#calc').click();await expect(page.locator('#out')).toContainText('Financement brut : 9000.00 €');await expect(page.locator('#out')).toContainText('Net indicatif après frais : 8825.00 €');
});
test('Diagram example and specification generation',async({page})=>{
 await page.locator('#exampleNode').click();await expect(page.locator('#board g')).toHaveCount(6);
 await page.locator('#specDiagram').click();await expect(page.locator('#specOutput')).toHaveValue(/SF-1 : Réception/);
});
test('No horizontal document overflow',async({page})=>{
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
});
