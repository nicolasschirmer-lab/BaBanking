import {test,expect} from '@playwright/test';
const create=async(page,name)=>{await page.locator('#name').fill(name);await page.locator('#create').click()};
const open=page=>page.locator('#nav').getByRole('button',{name:'Sentinelle',exact:true}).click();
const add=async(page,ref)=>{let f=page.locator('#panel form').first();await f.locator('[name=ref]').fill(ref);await f.locator('[name=title]').fill('Exigence '+ref);await f.locator('[name=criteria]').fill('Contrôle attendu');await f.getByRole('button',{name:'Ajouter l’exigence'}).click()};
test('Backlog isolé, preuve obligatoire, qualification réévaluée et persistante',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('/');
 await create(page,'Banque A');await open(page);await add(page,'EXG-01');
 const card=page.locator('form[data-ref="EXG-01"]');await card.locator('[name=status]').selectOption('Terminé');await card.locator('[name=testStatus]').selectOption('Réussi');await card.getByRole('button').click();await expect(page.locator('#panel [role=status]')).toContainText('invalide');
 await card.locator('[name=evidence]').fill('PV-001');await card.getByRole('button').click();await expect(page.locator('.pilot-card').filter({has:page.getByRole('heading',{name:'Banque A',exact:true})})).toContainText('GO documentaire');
 await create(page,'Projet B');await expect(page.locator('form[data-ref="EXG-01"]')).toHaveCount(0);await add(page,'EXG-01');await expect(page.locator('form[data-ref="EXG-01"] [name=evidence]')).toHaveValue('');
 await page.getByRole('button',{name:'Ouvrir Banque A'}).click();await expect(page.locator('form[data-ref="EXG-01"] [name=evidence]')).toHaveValue('PV-001');
 await page.reload();await open(page);await expect(page.locator('form[data-ref="EXG-01"] [name=evidence]')).toHaveValue('PV-001');
 await page.locator('form[data-ref="EXG-01"] [name=testStatus]').selectOption('Échec');await page.locator('form[data-ref="EXG-01"]').getByRole('button').click();await expect(page.locator('.pilot-card').filter({has:page.getByRole('heading',{name:'Banque A',exact:true})})).toContainText('NO GO');
 expect(errors).toEqual([]);
});
test('Pilote ARCANA et export JSON du projet actif',async({page})=>{
 await page.goto('/');await open(page);await page.getByRole('button',{name:'Créer le pilote ARCANA Quiz'}).click();
 await expect(page.locator('#status')).toContainText('ARCANA Quiz');await expect(page.locator('form[data-ref]')).toHaveCount(7);await expect(page.getByRole('button',{name:'Créer le pilote ARCANA Quiz'})).toBeDisabled();await expect(page.locator('.pilot-dashboard')).toContainText('0 / 7 tests réussis');
 await page.locator('#nav').getByRole('button',{name:'Livrables',exact:true}).click();
 const saved=page.waitForEvent('download');await page.getByRole('button',{name:'Exporter le projet JSON'}).click();const download=await saved;const stream=await download.createReadStream();let data='';for await(const chunk of stream)data+=chunk.toString();const json=JSON.parse(data);expect(json.name).toBe('ARCANA Quiz');expect(json.backlog).toHaveLength(7);
});
test('Diagramme et spécifications ne traversent pas les projets',async({page})=>{
 await page.goto('/');await create(page,'Banque A');await page.locator('#exampleNode').click();await page.locator('#specDiagram').click();await expect(page.locator('#specOutput')).toHaveValue(/Réception/);await create(page,'Projet B');await expect(page.locator('#board g')).toHaveCount(0);await expect(page.locator('#specOutput')).toHaveValue('');await page.locator('#projects').selectOption({label:'Banque A'});await expect(page.locator('#board g')).toHaveCount(6);
});
test('Affichage du tableau multiprojet sans débordement',async({page})=>{await page.goto('/');await open(page);await page.getByRole('button',{name:'Créer le pilote ARCANA Quiz'}).click();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)});
