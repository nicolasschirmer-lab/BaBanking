// PORT-003 — API consumption contract, transport injected by a trusted server adapter.
// Do not embed service bearer tokens in browser code.
import {validateRegistry} from './portfolio-registry.js';
const hex=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const id=v=>typeof v==='string'&&/^[a-z0-9][a-z0-9-]{0,63}$/.test(v);
export function createPortfolioClient({request,workspaceId}={}){
 if(typeof request!=='function'||!id(workspaceId))throw Error('Configuration client invalide.');
 return Object.freeze({async getPortfolio({etag=null,cached=null}={}){
  if(etag!==null&&(typeof etag!=='string'||!/^"[a-f0-9]{64}"$/.test(etag)))throw Error('ETag invalide.');
  const verify=body=>{
   if(!body||body.schemaVersion!==1||body.workspaceId!==workspaceId||!hex(body.digest)||body.revision!==body.registry?.revision||body.observedOn!==body.registry?.observedOn)throw Error('Réponse portefeuille invalide ou hors périmètre.');
   return structuredClone(validateRegistry(body.registry));
  };
  if(etag!==null&&cached===null)throw Error('Cache requis pour revalidation.');
  if(cached!==null)verify(cached);
  const r=await request({method:'GET',path:'/v1/portfolio',headers:etag?{'If-None-Match':etag}:{}});
  if(r?.status===304){
   if(etag===null||r.etag!==etag)throw Error('Réponse de revalidation incohérente.');
   return {status:'not_modified',etag,registry:verify(cached),envelope:structuredClone(cached)};
  }
  if(r?.status!==200)throw Error('Portefeuille indisponible : '+(Number.isInteger(r?.status)?r.status:'transport'));
  const registry=verify(r.body);
  if(typeof r.etag!=='string'||!/^"[a-f0-9]{64}"$/.test(r.etag))throw Error('ETag source absent.');
  if(cached&&r.body.revision<cached.revision)throw Error('Révision source régressive.');
  if(cached&&r.body.revision===cached.revision&&r.body.digest!==cached.digest)throw Error('Conflit de révision source.');
  return {status:'available',etag:r.etag,registry,envelope:structuredClone(r.body)};
 }});
}
