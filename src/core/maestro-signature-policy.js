// Crypto-agility boundary. Algorithms are provided by reviewed implementations.
export function createSignaturePolicy({profiles,requiredProfile}){
 if(!profiles||typeof profiles!=='object'||typeof requiredProfile!=='string'||!Object.hasOwn(profiles,requiredProfile))throw Error('INVALID_SIGNATURE_POLICY');
 const verifiers=new Map(Object.entries(profiles));
 if([...verifiers].some(([id,verify])=>!/^[a-z0-9][a-z0-9-]{0,63}$/.test(id)||typeof verify!=='function'))throw Error('INVALID_SIGNATURE_POLICY');
 return Object.freeze({requiredProfile,async verify(envelope,scope){
 try{
 if(!envelope||envelope.profile!==requiredProfile||!Object.hasOwn(envelope,'evidence'))return false;
 const snapshot=structuredClone(envelope.evidence);
 return await verifiers.get(requiredProfile)(snapshot,structuredClone(scope))===true;
 }catch{return false;}
 }});
}
