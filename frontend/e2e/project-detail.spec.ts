import {test,expect} from '@playwright/test';
test.beforeEach(async({page})=>{
 await page.goto('/');
 await page.getByRole('button',{name:'Projets',exact:true}).click();
 await page.getByLabel('Nom du projet',{exact:true}).fill('Projet qualification');
 await page.getByRole('button',{name:'Créer le projet',exact:true}).click();
 await expect(page.getByRole('region',{name:'Fiche projet'})).toBeVisible();
});
test('metadata persists after reload',async({page})=>{
 const detail=page.getByRole('region',{name:'Fiche projet'});
 await detail.getByLabel('Client',{exact:true}).fill('Banque test');
 await detail.getByLabel('Phase',{exact:true}).selectOption('cadrage');
 await detail.getByRole('button',{name:'Enregistrer les informations'}).click();
 await expect(page.getByText('Informations du projet enregistrées.',{exact:true})).toBeVisible();
 await page.reload();
 await page.getByRole('button',{name:'Projets',exact:true}).click();
 await expect(detail.getByLabel('Client',{exact:true})).toHaveValue('Banque test');
 await expect(detail.getByLabel('Phase',{exact:true})).toHaveValue('cadrage');
});
test('cancel navigation preserves unsaved metadata',async({page})=>{
 const detail=page.getByRole('region',{name:'Fiche projet'});
 await detail.getByLabel('Client',{exact:true}).fill('Brouillon');
 page.once('dialog',d=>d.dismiss());
 await page.getByRole('navigation',{name:'Navigation principale'}).getByRole('button',{name:'Accueil',exact:true}).click();
 await expect(detail.getByLabel('Client',{exact:true})).toHaveValue('Brouillon');
 page.once('dialog',d=>d.accept());
 await page.getByRole('navigation',{name:'Navigation principale'}).getByRole('button',{name:'Accueil',exact:true}).click();
 await expect(detail).toHaveCount(0);
});
test('breadcrumb returns to projects from conception',async({page})=>{
 await page.getByRole('button',{name:'Atelier de conception',exact:true}).click();
 const crumb=page.getByRole('navigation',{name:'Fil d’Ariane'});
 await expect(crumb.getByText('Conception',{exact:true})).toHaveAttribute('aria-current','page');
 await crumb.getByRole('button',{name:'Projets',exact:true}).click();
 await expect(page.getByRole('region',{name:'Fiche projet'})).toBeVisible();
});
test('theme toggle and keyboard focus',async({page})=>{
 const toggle=page.getByRole('button',{name:'Thème sombre',exact:true});
 const initial=await toggle.getAttribute('aria-pressed');
 await toggle.focus();
 await expect(toggle).toBeFocused();
 await page.keyboard.press('Space');
 await expect(toggle).toHaveAttribute('aria-pressed',initial==='true'?'false':'true');
});
