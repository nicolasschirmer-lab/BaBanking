export const PROJECT_PHASES=['initialisation','cadrage','conception','developpement','recette','qualification','production','maintenance','archive'] as const;
export type ProjectPhase=typeof PROJECT_PHASES[number];
export interface ProjectMetadata {description:string;client:string;sponsor:string;owner:string;phase:ProjectPhase|null}
export function validateMetadata(input:unknown):ProjectMetadata {
 if(!input||typeof input!=='object'||Array.isArray(input))throw new Error('Métadonnées invalides.');
 const x=input as Record<string,unknown>;
 const field=(key:string,max:number):string=>{const v=x[key];if(typeof v!=='string'||v.trim().length>max)throw new Error('Champ invalide : '+key);return v.trim();};
 const phase=x['phase'];if(phase!==null&&!PROJECT_PHASES.includes(phase as ProjectPhase))throw new Error('Phase invalide.');
 return {description:field('description',4000),client:field('client',200),sponsor:field('sponsor',200),owner:field('owner',200),phase:phase as ProjectPhase|null};
}
export function emptyMetadata():ProjectMetadata{return {description:'',client:'',sponsor:'',owner:'',phase:null};}
