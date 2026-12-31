import {DatabaseSync} from 'node:sqlite';
import {dirname} from 'node:path';
import {lstatSync,existsSync,openSync,closeSync} from 'node:fs';
export function openPrivateDatabase(filename){
 const dir=lstatSync(dirname(filename));
 if(!dir.isDirectory()||dir.isSymbolicLink()||(dir.mode&0o022))throw Error('PRIVATE_DIRECTORY_REQUIRED');
 if(!existsSync(filename))closeSync(openSync(filename,'wx',0o600));
 const f=lstatSync(filename);
 if(!f.isFile()||f.isSymbolicLink()||(f.mode&0o077))throw Error('PRIVATE_FILE_REQUIRED');
 return new DatabaseSync(filename);
}
export function transactionRunner(db){
 return fn=>{db.exec('BEGIN IMMEDIATE');try{const r=fn();db.exec('COMMIT');return r;}catch(e){db.exec('ROLLBACK');throw e;}};
}
