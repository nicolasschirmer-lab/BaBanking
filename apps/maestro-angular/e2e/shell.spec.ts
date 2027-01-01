import {test,expect} from '@playwright/test';
test('Angular shell renders all modules without authenticated session',async({page})=>{
 const requests:string[]=[];const errors:string[]=[];
 page.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/api/maestro/'))requests.push(r.url());});
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/');
 await expect(page.getByRole('heading',{name:'Maestro Control Center'})).toBeVisible();
 await expect(page.getByText('Non connecté',{exact:true})).toBeVisible();
 for(const selector of ['maestro-recovery','maestro-tasks','maestro-anomalies'])await expect(page.locator(selector)).toBeVisible();
 await expect(page.getByRole('button',{name:'Consulter le diagnostic'})).toBeDisabled();
 expect(requests).toEqual([]);expect(errors).toEqual([]);
});

test('Unauthenticated modules explain the required connection and prevent all requests',async({page})=>{
 const requests:string[]=[];const errors:string[]=[];
 page.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/api/maestro/'))requests.push(r.url());});
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/');
 const message='Connectez-vous et sélectionnez un projet pour continuer.';
 for(const [selector,button] of [['maestro-recovery','Consulter le diagnostic'],['maestro-tasks','Actualiser les tâches'],['maestro-anomalies','Actualiser les anomalies']]){
  const module=page.locator(selector);
  await expect(module.getByRole('status')).toHaveText(message);
  await expect(module.getByRole('button',{name:button})).toBeDisabled();
 }
 await page.getByLabel('Identifiant du traitement').fill('run-demo');
 await expect(page.getByRole('button',{name:'Consulter le diagnostic'})).toBeDisabled();
 await expect(page.locator('maestro-recovery').getByRole('status')).toHaveText(message);
 expect(requests).toEqual([]);expect(errors).toEqual([]);
});
