import {inflateRawSync} from 'node:zlib';
export function decodeReceiptZip(b,{filename,maxOutputBytes}){
 const fail=()=>{throw Error('INVALID_RECEIPT_ZIP');};
 if(!Buffer.isBuffer(b)||b.length<98||b.length>1048576||filename!=='maestro-receipt.json'||!Number.isInteger(maxOutputBytes)||maxOutputBytes<1||maxOutputBytes>65536)fail();
 const e=b.length-22;
 if(b.readUInt32LE(e)!==0x06054b50||b.readUInt32LE(e+4)!==0||b.readUInt16LE(e+8)!==1||b.readUInt16LE(e+10)!==1||b.readUInt16LE(e+20)!==0)fail();
 const c=b.readUInt32LE(e+16),cs=b.readUInt32LE(e+12);
 if(c<30||c+cs!==e||cs<46||b.readUInt32LE(c)!==0x02014b50)fail();
 const flags=b.readUInt16LE(c+8),method=b.readUInt16LE(c+10),crc=b.readUInt32LE(c+16),compressed=b.readUInt32LE(c+20),size=b.readUInt32LE(c+24),n=b.readUInt16LE(c+28),x=b.readUInt16LE(c+30),comment=b.readUInt16LE(c+32);
 if(flags&~0x808||![0,8].includes(method)||size>maxOutputBytes||b.readUInt16LE(c+34)!==0||b.readUInt32LE(c+42)!==0||46+n+x+comment!==cs||b.subarray(c+46,c+46+n).toString()!==filename)fail();
 if(b.readUInt32LE(0)!==0x04034b50||b.readUInt16LE(6)!==flags||b.readUInt16LE(8)!==method)fail();
 const ln=b.readUInt16LE(26),lx=b.readUInt16LE(28),start=30+ln+lx,end=start+compressed;
 if(end>c||b.subarray(30,30+ln).toString()!==filename)fail();
 if(flags&8){const d=c-end;if(d!==12&&d!==16)fail();const p=end+(d===16?4:0);if(d===16&&b.readUInt32LE(end)!==0x08074b50)fail();if(b.readUInt32LE(p)!==crc||b.readUInt32LE(p+4)!==compressed||b.readUInt32LE(p+8)!==size)fail();}else if(end!==c||b.readUInt32LE(14)!==crc||b.readUInt32LE(18)!==compressed||b.readUInt32LE(22)!==size)fail();
 const data=method===0?b.subarray(start,end):inflateRawSync(b.subarray(start,end),{maxOutputLength:maxOutputBytes});
 if(data.length!==size||data.length>maxOutputBytes)fail();
 let actual=0xffffffff;for(const byte of data){actual^=byte;for(let i=0;i<8;i++)actual=(actual>>>1)^((actual&1)?0xedb88320:0);}
 if(((actual^0xffffffff)>>>0)!==crc)fail();
 return new TextDecoder('utf-8',{fatal:true}).decode(data);
}
