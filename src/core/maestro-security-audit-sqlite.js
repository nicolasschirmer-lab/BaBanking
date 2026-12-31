import {openPrivateDatabase} from './maestro-sqlite-policy.js';
export function createSecurityAuditStore(filename){
 const db=openPrivateDatabase(filename);
 db.exec("CREATE TABLE IF NOT EXISTS security_denials (event_id TEXT PRIMARY KEY, timestamp TEXT NOT NULL, operation TEXT NOT NULL, status INTEGER NOT NULL, reason TEXT NOT NULL)");
 const insert=db.prepare('INSERT INTO security_denials VALUES (?,?,?,?,?)');
 function append(event){
  const {eventId,timestamp,operation,status,reason}=event??{};
  if(typeof eventId!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(eventId)||typeof timestamp!=='string'||!Number.isFinite(Date.parse(timestamp))||new Date(timestamp).toISOString()!==timestamp||!['anomaly:read','dashboard:read','supervision:read','supervision:start','supervision:stop','session:login','session:logout'].includes(operation)||!((status===401&&reason==='UNAUTHENTICATED')||(status===403&&reason==='FORBIDDEN')))throw Error('INVALID_SECURITY_EVENT');
  insert.run(eventId,timestamp,operation,status,reason);
 }
 return Object.freeze({append,close:()=>db.close()});
}
