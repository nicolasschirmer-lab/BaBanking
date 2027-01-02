// CSV export: semicolon delimiter, UTF-8 BOM, quoted fields.
function field(value,numeric=false){
 let s=String(value??'');
 if(!numeric && /^[\s\u0000-\u001f]*[=+\-@]/u.test(s))s="'"+s;
 return '"'+s.replaceAll('"','""')+'"';
}
const columns=['adherentId','debtorId','currency','sourceId','targetId','amountMinor','residualMinor','status'];
export function exportAllocations(rows){
 if(!Array.isArray(rows))throw new Error('INVALID_ROWS');
 return '\uFEFF'+[columns.map(x=>field(x)).join(';'),...rows.map(r=>columns.map(k=>{
 const numeric=k==='amountMinor'||k==='residualMinor';
 if(numeric&&(typeof r[k]!=='string'||! /^(0|[1-9][0-9]*)$/.test(r[k])))throw new Error('INVALID_AMOUNT');
 return field(r[k],numeric);
 }).join(';'))].join('\r\n')+'\r\n';
}
