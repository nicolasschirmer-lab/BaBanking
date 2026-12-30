const { test, expect } = require('@playwright/test');
test.beforeEach(async ({page}) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('dialog', d => d.accept());
  await page.goto('/');
  test.info().annotations.push({type:'scope',description:'Application principale'});
  page.__errors = errors;
});
test.afterEach(async ({page}) => {
  expect(page.__errors || []).toEqual([]);
});
test('Création et persistance du projet et des besoins', async ({page}) => {
  await page.locator('#name').fill('Projet recette');
  await page.locator('#create').click();
  await expect(page.locator('#status')).toContainText('Projet recette');
  await page.locator('#nav').getByRole('button',{name:'Besoins',exact:true}).click();
  await page.locator('#panel textarea').fill('RG-TEST : contrôle obligatoire');
  await page.locator('#panel').getByRole('button',{name:'Sauvegarder',exact:true}).click();
  await page.reload();
  await expect(page.locator('#panel textarea')).toHaveValue('RG-TEST : contrôle obligatoire');
});
test('Navigation sans projet', async ({page}) => {
  for (const name of ['Besoins','Modélisation','Crédit','Affacturage','Recette','Référentiel','Livrables']) {
    await page.locator('#nav').getByRole('button',{name,exact:true}).click();
    await expect(page.locator('#panel h2')).toHaveText(name);
  }
});
test('Crédit : contrôle des paramètres', async ({page}) => {
  await page.locator('#nav').getByRole('button',{name:'Crédit',exact:true}).click();
  await page.locator('#cap').fill('-1');
  await page.locator('#calc').click();
  await expect(page.locator('#out')).toHaveText('Paramètres invalides');
  await page.locator('#cap').fill('200000');
  await page.locator('#calc').click();
  await expect(page.locator('#out')).toContainText('TAEG indicatif');
});
test('Affacturage : financement et rejet', async ({page}) => {
  await page.locator('#nav').getByRole('button',{name:'Affacturage',exact:true}).click();
  await page.locator('#calc').click();
  await expect(page.locator('#out')).toContainText('9000.00');
  await page.locator('#advance').fill('101');
  await page.locator('#calc').click();
  await expect(page.locator('#out')).toHaveText('Paramètres invalides');
});
test('Absence de débordement horizontal', async ({page}) => {
  for (const name of ['Besoins','Modélisation','Crédit','Affacturage','Recette','Référentiel','Livrables']) {
    await page.locator('#nav').getByRole('button',{name,exact:true}).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),name).toBe(true);
  }
});
