import {defineConfig} from '@playwright/test';
export default defineConfig({
 testDir:'./e2e',
 fullyParallel:false,
 workers:1,
 retries:0,
 timeout:30000,
 forbidOnly:true,
 reporter:[['list'],['json',{outputFile:'test-results/results.json'}]],
 use:{baseURL:'http://127.0.0.1:4200',browserName:'chromium',trace:'retain-on-failure',screenshot:'only-on-failure'},
 webServer:{command:'npm run start -- --host 127.0.0.1 --port 4200',url:'http://127.0.0.1:4200',reuseExistingServer:false,timeout:120000}
});
