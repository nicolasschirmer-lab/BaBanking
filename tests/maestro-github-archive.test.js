import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGithubArchiveReader} from '../src/core/maestro-github-archive.js';
test('archive download does not forward credentials and rejects unsafe redirects and sizes',async()=>{
 let location='https://example.blob.core.windows.net/container/file',body='{}',calls=[];
 const read=createGithubArchiveReader({token:'fixture',repository:'owner/repo',decodeZip:async b=>b.toString(),fetchImpl:async(url,options)=>{
 calls.push({url,options});
 return url.startsWith('https://api.github.com/')?new Response(null,{status:302,headers:{location}}):new Response(body);
 }});
 const target={repository:'owner/repo',artifactId:1,filename:'maestro-receipt.json',maxBytes:16};
 assert.deepEqual(await read(target),{});
 assert.equal(calls[0].options.headers.Authorization,'Bearer fixture');
 assert.equal(calls[1].options.headers,undefined);
 location='https://untrusted.example/file';
 await assert.rejects(read(target),/UNTRUSTED_ARCHIVE_HOST/);
 assert.equal(calls.length,3);
 location='https://example.blob.core.windows.net/container/file';
 body='x'.repeat(17);
 await assert.rejects(read(target),/ARCHIVE_TOO_LARGE/);
});
