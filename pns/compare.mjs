// Pure canonical snapshot comparison; allocation is a separate increment.
const kinds=new Set(['invoice','credit','payment','adjustment']);
function index(rows){
 if(!Array.isArray(rows)) throw new Error('INVALID_ROWS');
 const map=new Map();
 for(const r of rows){
  if(!r || !['adherentId','debtorId','currency','entryId'].every(k=>typeof r[k]==='string'&&r[k].trim()===r[k]&&r[k].length>0)|| !/^[A-Z]{3}$/.test(r.currency)||!kinds.has(r.kind)||typeof r.signedAmountMinor!=='string'||! /^-?(0|[1-9][0-9]*)$/.test(r.signedAmountMinor)) throw new Error('INVALID_ROW');
  if(r.invoiceReference!=null && typeof r.invoiceReference!=='string') throw new Error('INVALID_REFERENCE');
  const amount=BigInt(r.signedAmountMinor);
  if((r.kind==='invoice'&&amount<=0n)||(['credit','payment'].includes(r.kind)&&amount>=0n)) throw new Error('INVALID_SIGN');
  const key=JSON.stringify([r.adherentId,r.debtorId,r.currency,r.entryId]);
  if(map.has(key)) throw new Error('DUPLICATE_KEY');
  map.set(key,{adherentId:r.adherentId,debtorId:r.debtorId,currency:r.currency,entryId:r.entryId,kind:r.kind,signedAmountMinor:amount.toString(),invoiceReference:r.invoiceReference??null});
 }
 return map;
}
export function compareSnapshots(before,after,{mode,tenantId}={}){
 if(!['cumulative','open-items'].includes(mode)||typeof tenantId!=='string'||!tenantId.trim()) throw new Error('INVALID_CONTEXT');
 const a=index(before),b=index(after), totals=new Map(), rows=[];
 for(const key of [...new Set([...a.keys(),...b.keys()])].sort()){
  const x=a.get(key)??null,y=b.get(key)??null,c=(x??y).currency;
  const opening=BigInt(x?.signedAmountMinor??'0'),closing=BigInt(y?.signedAmountMinor??'0'),delta=closing-opening;
  const status=!x?'added':!y?'removed':JSON.stringify(x)===JSON.stringify(y)?'unchanged':'modified';
  rows.push({key,status,before:x,after:y,deltaMinor:delta.toString(),anomaly:status==='removed'?(mode==='open-items'?'UNEXPLAINED_DISAPPEARANCE':'CUMULATIVE_REMOVAL'):null});
  const t=totals.get(c)??{opening:0n,closing:0n,added:0n,removed:0n,modified:0n};
  t.opening+=opening;t.closing+=closing;
  if(status==='added')t.added+=closing;
  if(status==='removed')t.removed+=opening;
  if(status==='modified')t.modified+=delta;
  totals.set(c,t);
 }
 return {tenantId,mode,rows,totals:[...totals].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([currency,t])=>({currency,...Object.fromEntries(Object.entries(t).map(([k,v])=>[k,v.toString()])),balanced:t.opening+t.added-t.removed+t.modified===t.closing}))};
}
