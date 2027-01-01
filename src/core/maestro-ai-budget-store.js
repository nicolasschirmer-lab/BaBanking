import {openPrivateDatabase,transactionRunner} from './maestro-sqlite-policy.js';
export function openAiBudgetStore({filename,authorize=()=>false}){
 const db=openPrivateDatabase(filename),tx=transactionRunner(db);
 db.exec("CREATE TABLE IF NOT EXISTS ai_budgets(tenant TEXT,project TEXT,period TEXT,ceiling INTEGER NOT NULL CHECK(ceiling>=0),PRIMARY KEY(tenant,project,period)) STRICT; CREATE TABLE IF NOT EXISTS ai_reservations(tenant TEXT,project TEXT,period TEXT,id TEXT,amount INTEGER NOT NULL CHECK(amount>0),actual INTEGER,state TEXT NOT NULL,PRIMARY KEY(tenant,project,period,id)) STRICT;");
 function guard(s,action){if(!s||![s.tenantId,s.projectId].every(v=>typeof v==='string'&&v.trim()&&v.length<=256)||typeof s.period!=='string'||!/^\d{4}-(0[1-9]|1[0-2])$/.test(s.period)||authorize({...s,action})!==true)throw Error('FORBIDDEN');return [s.tenantId,s.projectId,s.period];}
 const money=n=>Number.isSafeInteger(n)&&n>=0&&n<=1000000000000;
 function usage(k){return db.prepare("SELECT COALESCE(SUM(CASE WHEN state='settled' THEN actual ELSE amount END),0) AS total FROM ai_reservations WHERE tenant=? AND project=? AND period=?").get(...k).total;}
 return Object.freeze({
 setCeiling(s,ceiling){const k=guard(s,'budget:configure');if(!money(ceiling))throw Error('INVALID_AMOUNT');return tx(()=>{if(usage(k)>ceiling)throw Error('BELOW_COMMITTED_USAGE');db.prepare('INSERT INTO ai_budgets VALUES(?,?,?,?) ON CONFLICT(tenant,project,period) DO UPDATE SET ceiling=excluded.ceiling').run(...k,ceiling);});},
 reserve(s,id,amount){const k=guard(s,'budget:reserve');if(typeof id!=='string'||!id.trim()||id.length>256||!money(amount)||amount===0)throw Error('INVALID_RESERVATION');return tx(()=>{const existing=db.prepare('SELECT amount,state FROM ai_reservations WHERE tenant=? AND project=? AND period=? AND id=?').get(...k,id);if(existing)return {approved:false,reason:'DUPLICATE_RESERVATION'};const b=db.prepare('SELECT ceiling FROM ai_budgets WHERE tenant=? AND project=? AND period=?').get(...k);if(!b||usage(k)+amount>b.ceiling)return {approved:false,reason:'BUDGET_EXCEEDED'};db.prepare("INSERT INTO ai_reservations VALUES(?,?,?,?,?,NULL,'reserved')").run(...k,id,amount);return {approved:true};});},
 settle(s,id,actual){const k=guard(s,'budget:settle');if(!money(actual))throw Error('INVALID_AMOUNT');return tx(()=>{const r=db.prepare("UPDATE ai_reservations SET actual=?,state='settled' WHERE tenant=? AND project=? AND period=? AND id=? AND state='reserved' AND amount>=?").run(actual,...k,id,actual);return r.changes===1;});},
 status(s){const k=guard(s,'budget:read');const b=db.prepare('SELECT ceiling FROM ai_budgets WHERE tenant=? AND project=? AND period=?').get(...k);return {ceiling:b?.ceiling??0,committed:usage(k),remaining:(b?.ceiling??0)-usage(k)};},
 close(){db.close();}
 });
}
