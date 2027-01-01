import {test,expect} from '@playwright/test';
const portfolio=page=>page.locator('#nav').getByRole('button',{name:'Portefeuille',exact:true}).click();
const sentinelle=page=>page.locator('#nav').getByRole('button',{name:'Sentinelle',exact:true}).click();
test('source backlog visible, local space linked and no implied qualification',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('/');await portfolio(page);
 const catalog=await page.evaluate(async()=> (await import('./data/portfolio-registry.js')).portfolioRegistry);await expect(page.locator('[data-registry-project]')).toHaveCount(catalog.projects.length);const c=page.locator('[data-registry-project=regula]');
 await c.locator('summary').click();await expect(c.locator('[data-central-ref]')).toHaveCount(catalog.projects.find(p=>p.id==='regula').items.length);
 await c.getByRole('button',{name:'Créer l’espace — Regula'}).click();await expect(page.locator('[data-central-backlog=regula]')).toHaveCount(1);
 await expect(page.locator('form[data-ref]')).toHaveCount(0);await expect(page.locator('.pilot-dashboard')).toContainText('NO GO');
 await page.reload();await portfolio(page);await expect(page.locator('[data-registry-project=regula]')).toContainText('Espace local rattaché');await expect(page.locator('#projects option')).toHaveCount(2);expect(errors).toEqual([]);
});
test('existing workspace preserved; duplicate and mismatch refused, explicit association persists',async({page})=>{
 await page.goto('/');await page.locator('#name').fill('Regula');await page.locator('#create').click();
 await page.locator('#panel textarea').fill('Livrable existant');page.on('dialog',d=>d.accept());await page.locator('#panel').getByRole('button',{name:'Sauvegarder'}).click();
 const prior=await page.evaluate(()=>JSON.parse(localStorage.getItem('ba-v2')));await portfolio(page);
 await page.locator('[data-registry-project=regula]').getByRole('button',{name:'Créer l’espace — Regula'}).click();await expect(page.locator('#panel [role=alert]')).toContainText('même nom');
 await page.locator('[data-registry-project=maestro]').getByRole('button',{name:'Rattacher au projet actif : Regula'}).click();await expect(page.locator('#panel [role=alert]')).toContainText('noms');
 await page.locator('[data-registry-project=regula]').getByRole('button',{name:'Rattacher au projet actif : Regula'}).click();
 const after=await page.evaluate(()=>JSON.parse(localStorage.getItem('ba-v2')));expect(after.projects.length).toBe(1);expect(after.projects[0].docs).toEqual(prior.projects[0].docs);expect(after.projects[0].id).toBe(prior.projects[0].id);expect(after.projects[0].registryId).toBe('regula');
 await page.reload();await sentinelle(page);await expect(page.locator('[data-central-backlog=regula]')).toHaveCount(1);
});
test('ARCANA pilot reused, unverified products not assigned invented backlog',async({page})=>{
 await page.goto('/');await sentinelle(page);await page.getByRole('button',{name:'Créer le pilote ARCANA Quiz'}).click();await portfolio(page);
 await expect(page.locator('[data-registry-project=arcana-quiz]')).toContainText('Espace local rattaché');const catalog=await page.evaluate(async()=> (await import('./data/portfolio-registry.js')).portfolioRegistry);const cash=catalog.projects.find(p=>p.id==='cash-control');await expect(page.locator('[data-registry-project=cash-control]')).toContainText(cash.items.length?cash.items.length+' éléments documentés':'Backlog à consolider');
 await page.locator('[data-registry-project=cash-control]').getByRole('button',{name:'Créer l’espace — Cash Control'}).click();await expect(page.locator('form[data-ref]')).toHaveCount(0);await expect(page.locator('#projects option')).toHaveCount(3);
});

test('professional site catalog exposes pinned evidence and does not fabricate local qualification',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('/');await portfolio(page);
 const card=page.locator('[data-registry-project=site-professionnel]');await expect(card).toHaveCount(1);await card.locator('summary').click();
 const catalog=await page.evaluate(async()=> (await import('./data/portfolio-registry.js')).portfolioRegistry);const project=catalog.projects.find(p=>p.id==='site-professionnel');
 await expect(card.locator('[data-central-ref]')).toHaveCount(project.items.length);expect(project.items.length).toBeGreaterThanOrEqual(34);
 for(const ref of ['PRO-ANG-07','ANG-ANO-02','ANO-05']){const item=card.locator('[data-central-ref="'+ref+'"]');await expect(item).toHaveCount(1);await expect(item.locator('a')).toHaveAttribute('href',/^https:\/\/github\.com\/nicolasschirmer-lab\/nicolas-schirmer-pro\/blob\/[0-9a-f]{40}\//);}
 await card.getByRole('button',{name:'Créer l’espace — Site professionnel Nicolas Schirmer'}).click();await expect(page.locator('[data-central-backlog=site-professionnel]')).toHaveCount(1);await expect(page.locator('form[data-ref]')).toHaveCount(0);await expect(page.locator('.pilot-dashboard')).toContainText('NO GO');expect(errors).toEqual([]);
});

test('FACTELIA visible and roadmap phases retain original semantics',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('/');await portfolio(page);
 const fact=page.locator('[data-registry-project=factelia]');await expect(fact).toHaveCount(1);await fact.locator('summary').click();
 const catalog=await page.evaluate(async()=> (await import('./data/portfolio-registry.js')).portfolioRegistry);
 await expect(fact.locator('[data-central-ref]')).toHaveCount(catalog.projects.find(p=>p.id==='factelia').items.length);
 await expect(fact.locator('[data-central-ref=FAC-0-001] a')).toHaveAttribute('href',/factelia\/blob\/[0-9a-f]{40}\//);
 const regula=page.locator('[data-registry-project=regula]');await regula.locator('summary').click();
 await expect(regula.locator('[data-central-ref=REG-ANG-009]')).toContainText('S1-S2');
 await expect(regula.locator('[data-central-ref=REG-ANG-010]')).toContainText('transverse');
 expect(errors).toEqual([]);
});
