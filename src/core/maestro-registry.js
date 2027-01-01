// MAE-001: deterministic, in-memory agent registry. No external actions.
const definitions = [
 ['maestro','Maestro',['orchestrate'],['workflow:coordinate']],
 ['eclaireur','Éclaireur',['test'],['test:execute']],
 ['architecte','Architecte',['audit','repair','refactor','maintain'],['code:propose']],
 ['sentinelle','Sentinelle',['qualify'],['qualification:decide']]
];
export function createRegistry(){
 const agents=new Map();
 function register({id,name,capabilities,permissions}){
  if(typeof id!=='string'||! /^[a-z][a-z0-9-]*$/.test(id)||typeof name!=='string'||!name.trim()||agents.has(id))throw Error('Identifiant ou nom invalide, ou agent déjà enregistré.');
  for(const list of [capabilities,permissions])if(!Array.isArray(list)||!list.length||list.some(v=>typeof v!=='string'||!v.trim()))throw Error('Capacités ou permissions invalides.');
  agents.set(id,{id,name,capabilities:[...new Set(capabilities)],permissions:[...new Set(permissions)],available:false});
 }
 function get(id){const a=agents.get(id);return a?structuredClone(a):null}
 function setAvailable(id,value){if(!agents.has(id)||typeof value!=='boolean')throw Error('Agent ou disponibilité invalide.');agents.get(id).available=value;}
 function can(id,capability,permission){const a=agents.get(id);return Boolean(a?.available&&a.capabilities.includes(capability)&&a.permissions.includes(permission));}
 return Object.freeze({register,get,list:()=>Array.from(agents.keys(),get),setAvailable,can});
}
export function defaultRegistry(){const r=createRegistry();for(const [id,name,capabilities,permissions] of definitions)r.register({id,name,capabilities,permissions});return r;}

