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
