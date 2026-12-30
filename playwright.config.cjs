const {defineConfig} = require('@playwright/test');
module.exports = defineConfig({
 testDir:'./e2e', retries:0, reporter:[['list'],['html',{open:'never'}]],
 use:{baseURL:'http://127.0.0.1:8000',trace:'retain-on-failure',screenshot:'only-on-failure'},
 webServer:{command:'npm run serve',url:'http://127.0.0.1:8000',reuseExistingServer:!process.env.CI},
 projects:[{name:'mobile',use:{viewport:{width:390,height:844},isMobile:true,hasTouch:true}},{name:'tablette',use:{viewport:{width:768,height:1024}}},{name:'desktop',use:{viewport:{width:1440,height:900}}}]
});
