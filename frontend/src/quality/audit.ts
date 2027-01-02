export type AuditAction='REFERENCE_PUBLISHED'|'ASSESSMENT_RECORDED'|'EXCEPTION_REQUESTED'|'EXCEPTION_APPROVED'|'EXCEPTION_REJECTED'|'VERSION_MIGRATED';
export interface AuditEvent {eventId:string;tenantId:string;referenceId:string;version:string;artifactId:string;actorId:string;action:AuditAction;occurredAt:string;sequence:number;decisionId:string}
const actions=new Set(['REFERENCE_PUBLISHED','ASSESSMENT_RECORDED','EXCEPTION_REQUESTED','EXCEPTION_APPROVED','EXCEPTION_REJECTED','VERSION_MIGRATED']);
export function appendAudit(history:readonly AuditEvent[],event:Omit<AuditEvent,'sequence'>,trustedTenantId:string):readonly AuditEvent[]{
 if(!trustedTenantId||event.tenantId!==trustedTenantId||history.some(e=>e.tenantId!==trustedTenantId))throw new Error('TENANT_MISMATCH');
 if(![event.eventId,event.referenceId,event.version,event.artifactId,event.actorId,event.decisionId].every(v=>typeof v==='string'&&v.trim())||!actions.has(event.action)||!Number.isFinite(Date.parse(event.occurredAt)))throw new Error('INVALID_EVENT');
 if(history.some((e,i)=>e.sequence!==i+1||e.eventId===event.eventId))throw new Error('INVALID_SEQUENCE_OR_DUPLICATE');
 const {eventId,tenantId,referenceId,version,artifactId,actorId,action,occurredAt,decisionId}=event;
 return Object.freeze([...history.map(e=>Object.freeze({...e})),Object.freeze({eventId,tenantId,referenceId,version,artifactId,actorId,action,occurredAt,decisionId,sequence:history.length+1})]);
}
