import {validSecurityIdentifier as valid} from './maestro-security-policy.js';
import {openPrivateDatabase,transactionRunner} from './maestro-sqlite-policy.js';
export function openGrantStore({filename,authorize,now=Date.now,isPrincipalActive=()=>false}){
 if(typeof authorize!=='function'||typeof isPrincipalActive!=='function')throw Error('INVALID_AUTHORIZATION');
 const db=openPrivateDatabase(filename),tx=transactionRunner(db);
 db.exec('CREATE TABLE IF NOT EXISTS grants (id TEXT PRIMARY KEY, userId TEXT NOT NULL, tenantId TEXT NOT NULL, projectId TEXT NOT NULL, payload TEXT NOT NULL, revoked INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS grant_audit (seq INTEGER PRIMARY KEY, id TEXT NOT NULL, actor TEXT NOT NULL, operation TEXT NOT NULL, at INTEGER NOT NULL)');
 db.exec('CREATE INDEX IF NOT EXISTS grants_active_scope ON grants(userId,tenantId,projectId) WHERE revoked=0; DROP INDEX IF EXISTS grants_audit_scope; DROP INDEX IF EXISTS grant_audit_grant_seq');

 db.exec('CREATE TABLE IF NOT EXISTS delegated_grants (id TEXT PRIMARY KEY, parentId TEXT NOT NULL, userId TEXT NOT NULL, tenantId TEXT NOT NULL, projectId TEXT NOT NULL, delegatorId TEXT NOT NULL, payload TEXT NOT NULL, expiresAt INTEGER NOT NULL, revoked INTEGER NOT NULL); CREATE INDEX IF NOT EXISTS delegated_scope ON delegated_grants(userId,tenantId,projectId) WHERE revoked=0; CREATE INDEX IF NOT EXISTS delegated_parent ON delegated_grants(parentId) WHERE revoked=0; CREATE TABLE IF NOT EXISTS delegation_audit (seq INTEGER PRIMARY KEY, id TEXT NOT NULL, actor TEXT NOT NULL, operation TEXT NOT NULL, tenantId TEXT NOT NULL, projectId TEXT NOT NULL, payload TEXT NOT NULL, expiresAt INTEGER NOT NULL, at INTEGER NOT NULL)');
 const MAX_DELEGATION_MS=24*60*60*1000;
 const readActions=new Set(['dashboard:read','task:read','anomaly:read','supervision:read']);
 function clock(){const at=now();if(!Number.isSafeInteger(at)||at<0)throw Error('INVALID_CLOCK');return at;}
 function record(row,actor,operation,at){
  db.prepare('INSERT INTO delegation_audit(id,actor,operation,tenantId,projectId,payload,expiresAt,at) VALUES (?,?,?,?,?,?,?,?)').run(row.id,actor,operation,row.tenantId,row.projectId,row.payload,row.expiresAt,at);
 }
 function normalize(g){
 if(!g||!['userId','tenantId','projectId'].every(k=>valid(g[k]))||!['dashboard:read','task:read','anomaly:read','supervision:read','supervision:control','fallback:read','fallback:plan','fallback:execute','fallback:reconcile'].includes(g.action))throw Error('INVALID_GRANT');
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
 const at=clock();
 db.prepare('INSERT INTO grant_audit(id,actor,operation,at) VALUES (?,?,?,?)').run(id,actor,operation,at);
 if(revoked){const children=db.prepare('SELECT * FROM delegated_grants WHERE parentId=? AND revoked=0').all(id);db.prepare('UPDATE delegated_grants SET revoked=1 WHERE parentId=? AND revoked=0').run(id);for(const row of children)record(row,actor,'parent:revoke',at);}
 return true;
 });
 }

 function delegationInput(input){
  const g=normalize(input);
  if(!readActions.has(g.action)||!valid(input.delegatorId)||input.delegatorId===g.userId)throw Error('INVALID_DELEGATION');
  const parent=normalize({...g,userId:input.delegatorId});
  const payload=JSON.stringify({...g,delegatorId:input.delegatorId});
  return {g,parentId:JSON.stringify(parent),id:payload,payload,delegatorId:input.delegatorId};
 }
 function delegate(actor,input){
  const {g,parentId,id,payload,delegatorId}=delegationInput(input),expiresAt=input.expiresAt;
  if(!valid(actor)||authorize({actor,...g,delegatorId,expiresAt,operation:'delegate'})!==true)throw Error('FORBIDDEN');
  return tx(()=>{
   const at=clock();
   if(!Number.isSafeInteger(expiresAt)||expiresAt<=at||expiresAt-at>MAX_DELEGATION_MS)throw Error('INVALID_EXPIRY');
   if(isPrincipalActive({id:delegatorId,tenantId:g.tenantId})!==true||isPrincipalActive({id:g.userId,tenantId:g.tenantId})!==true||!db.prepare('SELECT 1 FROM grants WHERE id=? AND revoked=0').get(parentId))throw Error('FORBIDDEN');
   const old=db.prepare('SELECT * FROM delegated_grants WHERE id=?').get(id);
   if(old&&old.revoked===0&&old.expiresAt===expiresAt)return false;
   db.prepare('INSERT INTO delegated_grants VALUES (?,?,?,?,?,?,?,?,0) ON CONFLICT(id) DO UPDATE SET expiresAt=excluded.expiresAt,revoked=0').run(id,parentId,g.userId,g.tenantId,g.projectId,delegatorId,payload,expiresAt);
   record({id,tenantId:g.tenantId,projectId:g.projectId,payload,expiresAt},actor,'delegate',at);
   return true;
  });
 }
 function revokeDelegation(actor,input){
  const {g,id,delegatorId}=delegationInput(input);
  if(!valid(actor)||authorize({actor,...g,delegatorId,operation:'delegation:revoke'})!==true)throw Error('FORBIDDEN');
  return tx(()=>{const row=db.prepare('SELECT * FROM delegated_grants WHERE id=? AND revoked=0').get(id);if(!row)return false;const at=clock();db.prepare('UPDATE delegated_grants SET revoked=1 WHERE id=?').run(id);record(row,actor,'delegation:revoke',at);return true;});
 }
 function delegationHistory(actor,scope,{after=0,limit=100}={}){
  if(!valid(actor)||!scope||!valid(scope.tenantId)||!valid(scope.projectId)||!Number.isSafeInteger(after)||after<0||!Number.isSafeInteger(limit)||limit<1||limit>500)throw Error('INVALID_SCOPE');
  if(authorize({actor,tenantId:scope.tenantId,projectId:scope.projectId,operation:'audit:read'})!==true)throw Error('FORBIDDEN');
  return db.prepare('SELECT seq,actor,operation,payload,expiresAt,at FROM delegation_audit WHERE tenantId=? AND projectId=? AND seq>? ORDER BY seq LIMIT ?').all(scope.tenantId,scope.projectId,after,limit).map(r=>({seq:r.seq,actor:r.actor,operation:r.operation,at:r.at,expiresAt:r.expiresAt,grant:JSON.parse(r.payload)}));
 }
 return Object.freeze({delegate,revokeDelegation,delegationHistory,grant:(actor,g)=>change(actor,g,'grant'),revoke:(actor,g)=>change(actor,g,'revoke'),
 findGrants(input){
  if(!input||!['userId','tenantId','projectId'].every(k=>valid(input[k])))throw Error('INVALID_SCOPE');
  const s=Object.freeze({userId:input.userId,tenantId:input.tenantId,projectId:input.projectId});
  const direct=()=>db.prepare('SELECT payload FROM grants WHERE userId=? AND tenantId=? AND projectId=? AND revoked=0').all(s.userId,s.tenantId,s.projectId).map(r=>JSON.parse(r.payload));
  const recipient=()=>isPrincipalActive({id:s.userId,tenantId:s.tenantId})===true;
  if(!recipient())return direct();
  const delegated=()=>db.prepare('SELECT d.id,d.payload,d.delegatorId FROM delegated_grants d JOIN grants p ON p.id=d.parentId WHERE d.userId=? AND d.tenantId=? AND d.projectId=? AND d.revoked=0 AND p.revoked=0 AND d.expiresAt>?').all(s.userId,s.tenantId,s.projectId,clock());
  const candidates=delegated(),approved=new Set(),principals=new Map();
  for(const row of candidates){
   if(!principals.has(row.delegatorId))principals.set(row.delegatorId,isPrincipalActive({id:row.delegatorId,tenantId:s.tenantId})===true);
   if(principals.get(row.delegatorId))approved.add(row.id);
  }
  if(!approved.size||!recipient())return direct();
  // Re-read after identity callbacks; an expired/revoked snapshot never grants access.
  const current=delegated();
  const unique=new Map(direct().map(g=>[JSON.stringify(g),g]));
  for(const row of current){if(!approved.has(row.id))continue;const g=normalize(JSON.parse(row.payload));unique.set(JSON.stringify(g),g);}
  return [...unique.values()];
 },
 history(actor,scope,{after=0,limit=100}={}){
 if(!valid(actor)||!scope||!valid(scope.tenantId)||!valid(scope.projectId)||!Number.isSafeInteger(after)||after<0||!Number.isSafeInteger(limit)||limit<1||limit>500)throw Error('INVALID_SCOPE');
 if(authorize({actor,tenantId:scope.tenantId,projectId:scope.projectId,operation:'audit:read'})!==true)throw Error('FORBIDDEN');
 return db.prepare('SELECT a.seq,a.actor,a.operation,a.at,g.payload FROM grant_audit a JOIN grants g ON a.id=g.id WHERE g.tenantId=? AND g.projectId=? AND a.seq>? ORDER BY a.seq LIMIT ?').all(scope.tenantId,scope.projectId,after,limit).map(r=>({seq:r.seq,actor:r.actor,operation:r.operation,at:r.at,grant:JSON.parse(r.payload)}));
 },
 close:()=>db.close()});
}
