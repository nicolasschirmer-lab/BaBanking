// Strict semicolon/comma CSV parser with quoted fields and embedded newlines.
export function parseCsv(text,{delimiter=';',maxRows=100000}={}){
 if(typeof text!=='string'||text.length>20000000||![';',','].includes(delimiter))throw new Error('INVALID_INPUT');
 text=text.replace(/^\uFEFF/,'');
 const rows=[];let row=[],field='',state=0;
 const push=()=>{row.push(field);field='';state=0};
 const end=()=>{push();rows.push(row);row=[];if(rows.length>maxRows+1)throw new Error('ROW_LIMIT')};
 for(let i=0;i<text.length;i++){
 const c=text[i];
 if(state===1){if(c==='"'){if(text[i+1]==='"'){field+='"';i++}else state=2}else field+=c;continue}
 if(c===delimiter){push();continue}
 if(c==='\r'||c==='\n'){if(c==='\r'&&text[i+1]==='\n')i++;end();continue}
 if(state===2)throw new Error('INVALID_QUOTE');
 if(c==='"'){if(field.length)throw new Error('INVALID_QUOTE');state=1}else field+=c;
 }
 if(state===1)throw new Error('UNCLOSED_QUOTE');
 if(row.length||field.length||state===2)end();
 const headers=rows.shift();
 if(!headers||headers.some(h=>!h.trim())||new Set(headers).size!==headers.length)throw new Error('INVALID_HEADERS');
 if(rows.some(r=>r.length!==headers.length))throw new Error('COLUMN_COUNT');
 return {headers,rows};
}
export function mapRows(parsed,mapping){
 const required=['adherentId','debtorId','currency','entryId','kind','signedAmountMinor'];
 const optional=['invoiceReference','entryDate'];
 const keys=[...required,...optional.filter(k=>mapping[k]!=null)];
 const indices=keys.map(k=>parsed.headers.indexOf(mapping[k]));
 if(indices.some(i=>i<0)||new Set(indices).size!==indices.length)throw new Error('INVALID_MAPPING');
 return parsed.rows.map(r=>Object.fromEntries(keys.map((k,i)=>[k,r[indices[i]]])));
}
