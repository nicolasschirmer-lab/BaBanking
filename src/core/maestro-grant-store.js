import {validSecurityIdentifier as valid} from './maestro-security-policy.js';
import {openPrivateDatabase,transactionRunner} from './maestro-sqlite-policy.js';
export function openGrantStore({filename,authorize,now=Date.now}){
 if(typeof authorize!=='function')throw Error('INVALID_AUTHORIZATION');
 const db=openPrivateDatabase(filename),tx=transactionRunner(db);
 db.exec('CREATE TABLE IF NOT EXISTS grants (id TEXT PRIMARY KEY, userId TEXT NOT NULL, tenantId TEXT NOT NULL, projectId TEXT NOT NULL, payload TEXT NOT NULL, revoked INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS grant_audit (seq INTEGER PRIMARY KEY, id TEXT NOT NULL, actor TEXT NOT NULL, operation TEXT NOT NULL, at INTEGER NOT NULL)');
 db.exec('CREATE INDEX IF NOT EXISTS grants_active_scope ON grants(userId,tenantId,projectId) WHERE revoked=0; CREATE INDEX IF NOT EXISTS grants_audit_scope ON grants(tenantId,projectId,id); CREATE INDEX IF NOT EXISTS grant_audit_grant_seq ON grant_audit(id,seq)');
 function normalize(g){
 if(!g||!['userId','tenantId','projectId'].every(k=>valid(g[k]))||!['dashboard:read','task:read'].includes(g.action))throw Error('INVALID_GRANT');
 const result={userId:g.userId,tenantId:g.tenantId,projectId:g.projectId,action:g.action};
 if(g.action==='task:read'){if(!valid(g.runId)||!valid(g.key)||!['architecte','eclaireur','sentinelle'].includes(g.agent))throw Error('INVALID_GRANT');Object.assign(result,{runId:g.runId,key:g.key,agent:g.agent});}
 return result;
 }
 function change(actor,input,operation){
 const g=normalize(input);if(!valid(actor)||authorize({actor,...g,operation})!==true)throw Error('FORBIDDEN');
 const id=JSON.stringify(g);
 return tx(()=>{
 const old=db.prepare('SELECT revoked FROM grants WHERE id=?').get(id);
 if(operation==='revoke'&&!old)return false;
 const revoked=operation==='revoke'?1:0;
 if(old&&old.revoked===revoked)return false;
 db.prepare('INSERT INTO grants VALUES (?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET revoked=excluded.revoked').run(id,g.userId,g.tenantId,g.projectId,JSON.stringify(g),revoked);
 db.prepare('INSERT INTO grant_audit(id,actor,operation,at) VALUES (?,?,?,?)').run(id,actor,operation,now());
 return true;
 });
 }
 return Object.freeze({grant:(actor,g)=>change(actor,g,'grant'),revoke:(actor,g)=>change(actor,g,'revoke'),
 findGrants(s){if(!s||!['userId','tenantId','projectId'].every(k=>valid(s[k])))throw Error('INVALID_SCOPE');return db.prepare('SELECT payload FROM grants WHERE userId=? AND tenantId=? AND projectId=? AND revoked=0').all(s.userId,s.tenantId,s.projectId).map(r=>JSON.parse(r.payload));},
 history(actor,scope,{after=0,limit=100}={}){
 if(!valid(actor)||!scope||!valid(scope.tenantId)||!valid(scope.projectId)||!Number.isSafeInteger(after)||after<0||!Number.isSafeInteger(limit)||limit<1||limit>500)throw Error('INVALID_SCOPE');
 if(authorize({actor,tenantId:scope.tenantId,projectId:scope.projectId,operation:'audit:read'})!==true)throw Error('FORBIDDEN');
 return db.prepare('SELECT a.seq,a.actor,a.operation,a.at,g.payload FROM grant_audit a JOIN grants g ON a.id=g.id WHERE g.tenantId=? AND g.projectId=? AND a.seq>? ORDER BY a.seq LIMIT ?').all(scope.tenantId,scope.projectId,after,limit).map(r=>({seq:r.seq,actor:r.actor,operation:r.operation,at:r.at,grant:JSON.parse(r.payload)}));
 },
 close:()=>db.close()});
}
