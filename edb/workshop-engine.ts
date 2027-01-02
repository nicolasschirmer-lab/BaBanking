export type Scope = Readonly<{tenantId:string; projectId:string}>;
export type Question = Readonly<{id:string; text:string; domain:string; dependsOn?:string; required:boolean}>;
export type Answer = Readonly<{questionId:string; value:string; author:string}>;
export type Session = Readonly<{scope:Scope; revision:number; answers:readonly Answer[]}>;
export function assertScope(session:Session, trusted:Scope):void {
 if (!trusted.tenantId || !trusted.projectId || session.scope.tenantId!==trusted.tenantId || session.scope.projectId!==trusted.projectId) throw new Error("SCOPE_DENIED");
}
export function propose(session:Session,trusted:Scope,domain:string,catalog:readonly Question[]):Question[]{
 assertScope(session,trusted);
 const answered=new Set(session.answers.map(a=>a.questionId));
 const seen=new Set<string>();
 return catalog.filter(q=>{
 if(seen.has(q.id)||answered.has(q.id)||(q.domain!=="common"&&q.domain!==domain)||(q.dependsOn&&!answered.has(q.dependsOn))) return false;
 seen.add(q.id);return true;
 });
}
export function recordAnswer(session:Session,trusted:Scope,expectedRevision:number,question:Question,value:string,actor:string):Session{
 assertScope(session,trusted);
 if(session.revision!==expectedRevision)throw new Error("REVISION_CONFLICT");
 if(!actor.trim()||!value.trim()||!question.id.trim())throw new Error("INVALID_ANSWER");
 if(question.dependsOn&&!session.answers.some(a=>a.questionId===question.dependsOn))throw new Error("DEPENDENCY_MISSING");
 return {...session,revision:session.revision+1,answers:[...session.answers.filter(a=>a.questionId!==question.id),{questionId:question.id,value:value.trim(),author:actor}]};
}
export function draftRequirements(session:Session,trusted:Scope){
 assertScope(session,trusted);
 return session.answers.map(a=>({id:"REQ-"+a.questionId,sourceQuestionId:a.questionId,sourceRevision:session.revision,description:a.value,origin:"expressed" as const,status:"draft" as const}));
}
export const starterCatalog:readonly Question[]=[
{id:"objective",text:"Quel problème métier souhaitez-vous résoudre ?",domain:"common",required:true},
{id:"actors",text:"Qui sont les utilisateurs cibles ?",domain:"common",required:true},
{id:"copro-docs",text:"Quels documents comptables contrôler ?",domain:"copro",required:true},
{id:"copro-controls",text:"Quelles anomalies détecter ?",domain:"copro",dependsOn:"copro-docs",required:true},
{id:"factoring-contracts",text:"Quels types de contrats d’affacturage gérer ?",domain:"factoring",required:true},
{id:"factoring-funding",text:"Quelles modalités de financement ?",domain:"factoring",dependsOn:"factoring-contracts",required:true}
];
