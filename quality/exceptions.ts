import type {Criterion} from './evaluate.ts';
export interface ExceptionRequest {tenantId:string;version:string;artifactId:string;criterionId:string;reason:string;requestedBy:string;approvedBy:string;approvedAt:string;expiresAt:string;approvalId:string}
export interface TrustedContext {tenantId:string;version:string;artifactId:string;nowMs:number;exceptionEligibleIds:ReadonlySet<string>;verifyApproval:(request:ExceptionRequest)=>boolean}
export function checkException(criterion:Criterion,request:ExceptionRequest,ctx:TrustedContext):{valid:boolean;reason:string}{
 const deny=(reason:string)=>({valid:false,reason});
 if(criterion.protected||!ctx.exceptionEligibleIds.has(criterion.id))return deny('NOT_WAIVABLE');
 if(!ctx.tenantId||!ctx.version||!ctx.artifactId||request.tenantId!==ctx.tenantId||request.version!==ctx.version||request.artifactId!==ctx.artifactId||request.criterionId!==criterion.id)return deny('SCOPE_MISMATCH');
 if(![request.reason,request.requestedBy,request.approvedBy,request.approvalId].every(v=>typeof v==='string'&&v.trim())||request.requestedBy===request.approvedBy)return deny('INVALID_APPROVAL');
 const parse=(v:string)=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString()===v?Date.parse(v):NaN;
 const start=parse(request.approvedAt),end=parse(request.expiresAt);
 if(!Number.isFinite(ctx.nowMs)||!Number.isFinite(start)||!Number.isFinite(end)||start>ctx.nowMs||end<=ctx.nowMs||end<=start)return deny('INVALID_OR_EXPIRED');
 try{if(ctx.verifyApproval(request)!==true)return deny('UNVERIFIED_APPROVAL')}catch{return deny('UNVERIFIED_APPROVAL')}
 return {valid:true,reason:'VERIFIED_EXCEPTION'};
}
