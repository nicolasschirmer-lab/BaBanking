import {validSecurityIdentifier as valid} from './maestro-security-policy.js';
import {openPrivateDatabase,transactionRunner} from './maestro-sqlite-policy.js';
export function openUserStore({filename,authorize}){
 if(typeof authorize!=='function')throw Error('INVALID_AUTHORIZATION');
 const db=openPrivateDatabase(filename),tx=transactionRunner(db);
 db.exec('CREATE TABLE IF NOT EXISTS maestro_users (issuer TEXT NOT NULL, subject TEXT NOT NULL, id TEXT NOT NULL, tenantId TEXT NOT NULL, active INTEGER NOT NULL, PRIMARY KEY(issuer,subject), UNIQUE(tenantId,id))');
 function findUser(s){
 if(!s||!valid(s.issuer)||!valid(s.subject))throw Error('INVALID_IDENTITY');
 const row=db.prepare('SELECT * FROM maestro_users WHERE issuer=? AND subject=?').get(s.issuer,s.subject);
 return row?{...row,active:row.active===1}:null;
 }
 return Object.freeze({findUser,
 isActive({id,tenantId}){if(!valid(id)||!valid(tenantId))return false;return db.prepare('SELECT active FROM maestro_users WHERE id=? AND tenantId=?').get(id,tenantId)?.active===1;},
 register(actor,u){
 if(!valid(actor)||!u||!['issuer','subject','id','tenantId'].every(k=>valid(u[k])))throw Error('INVALID_USER');
 if(authorize({actor,tenantId:u.tenantId,operation:'user:register'})!==true)throw Error('FORBIDDEN');
 return tx(()=>{if(findUser(u))throw Error('IDENTITY_ALREADY_REGISTERED');db.prepare('INSERT INTO maestro_users VALUES (?,?,?,?,1)').run(u.issuer,u.subject,u.id,u.tenantId);return findUser(u);});
 },
 setActive(actor,s,active){
 if(!valid(actor)||typeof active!=='boolean')throw Error('INVALID_USER');
 return tx(()=>{const u=findUser(s);if(!u||authorize({actor,tenantId:u.tenantId,operation:'user:status'})!==true)throw Error('FORBIDDEN');db.prepare('UPDATE maestro_users SET active=? WHERE issuer=? AND subject=?').run(Number(active),u.issuer,u.subject);return findUser(s);});
 },
 close:()=>db.close()});
}
