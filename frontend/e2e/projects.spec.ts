import {test,expect} from '@playwright/test';
for(const [width,height] of [[360,800],[390,844],[412,915],[844,390],[768,1024],[1024,768],[1280,800],[1440,900],[1920,1080]]){
 test.describe(`Projects ${width}x${height}`,()=>{
 test.use({viewport:{width,height}});
 test('create, search, archive and restore without horizontal overflow',async({page})=>{
 await page.goto('/');
 await page.getByRole('button',{name:'Projets',exact:true}).click();
 await page.getByRole('button',{name:'Créer le projet',exact:true}).click();
 await expect(page.getByText('Le nom du projet est obligatoire.',{exact:true})).toBeVisible();
 await page.getByLabel('Nom du projet',{exact:true}).fill('Projet recette');
 await page.getByRole('button',{name:'Créer le projet',exact:true}).click();
 await expect(page.getByText('Votre projet a été enregistré.',{exact:true})).toBeVisible();
 await page.getByLabel('Rechercher un projet').fill('Projet recette');
 const card=page.locator('article').filter({has:page.getByRole('heading',{name:'Projet recette',exact:true})});
 await expect(card).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 page.once('dialog',d=>d.accept());
 await card.getByRole('button',{name:'Archiver',exact:true}).click();
 await expect(card).toHaveCount(0);
 await page.getByLabel('Archivage',{exact:true}).selectOption('archived');
 await expect(card).toBeVisible();
 page.once('dialog',d=>d.accept());
 await card.getByRole('button',{name:'Restaurer',exact:true}).click();
 await page.getByLabel('Archivage',{exact:true}).selectOption('current');
 await expect(card).toBeVisible();
 await page.reload();
 await page.getByRole('button',{name:'Projets',exact:true}).click();
 await expect(card).toBeVisible();
 });
 });
}
