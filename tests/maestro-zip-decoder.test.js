import {test} from 'node:test';
import assert from 'node:assert/strict';
import {deflateRawSync} from 'node:zlib';
import {decodeReceiptZip} from '../src/core/maestro-zip-decoder.js';
function zip(data,{name='maestro-receipt.json',method=8,declared=data.length}={}){
 const n=Buffer.from(name),payload=method===8?deflateRawSync(data):data;
 let crc=0xffffffff;for(const byte of data){crc^=byte;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}crc=(crc^0xffffffff)>>>0;
 const l=Buffer.alloc(30),c=Buffer.alloc(46),e=Buffer.alloc(22);
 l.writeUInt32LE(0x04034b50);l.writeUInt16LE(20,4);l.writeUInt16LE(method,8);l.writeUInt32LE(crc,14);l.writeUInt32LE(payload.length,18);l.writeUInt32LE(declared,22);l.writeUInt16LE(n.length,26);
 c.writeUInt32LE(0x02014b50);c.writeUInt16LE(20,4);c.writeUInt16LE(20,6);c.writeUInt16LE(method,10);c.writeUInt32LE(crc,16);c.writeUInt32LE(payload.length,20);c.writeUInt32LE(declared,24);c.writeUInt16LE(n.length,28);
 e.writeUInt32LE(0x06054b50);e.writeUInt16LE(1,8);e.writeUInt16LE(1,10);e.writeUInt32LE(c.length+n.length,12);e.writeUInt32LE(l.length+n.length+payload.length,16);
 return Buffer.concat([l,n,payload,c,n,e]);
}
const options={filename:'maestro-receipt.json',maxOutputBytes:64};
test('accepts stored and deflated single receipt',()=>{for(const method of [0,8])assert.equal(decodeReceiptZip(zip(Buffer.from('{}'),{method}),options),'{}');});
test('rejects corruption, unexpected filenames and multiple entries',()=>{
 const b=zip(Buffer.from('{}'),{method:0});b[30+Buffer.byteLength(options.filename)]^=1;
 assert.throws(()=>decodeReceiptZip(b,options));
 assert.throws(()=>decodeReceiptZip(zip(Buffer.from('{}'),{name:'../receipt.json'}),options));
 const m=zip(Buffer.from('{}'));m.writeUInt16LE(2,m.length-12);assert.throws(()=>decodeReceiptZip(m,options));
});
test('rejects declared and actual oversized decompression',()=>{
 const data=Buffer.alloc(4096,65);
 assert.throws(()=>decodeReceiptZip(zip(data),options));
 assert.throws(()=>decodeReceiptZip(zip(data,{declared:2}),options));
});
