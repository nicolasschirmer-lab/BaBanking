// Keep the existing runtime validator as the single source of truth.
// @ts-expect-error Legacy JavaScript module has no declaration file.
import {isAnomaliesResponse as validateLegacy} from '../../../src/contracts/maestro-api-validation.js';
export type AnomalyStatus='open'|'diagnosing'|'retesting'|'qualifying'|'qualified'|'closed';
export type AnomalyOwner='architecte'|'eclaireur'|'sentinelle'|'maestro'|null;
export interface AnomalyScope {tenantId:string;projectId:string}
export interface AnomalyEntry extends AnomalyScope {
 id:string;agent:string;code:string;category:string;status:AnomalyStatus;assignee:AnomalyOwner;
 version:number;occurrences:number;firstSeen:string;lastSeen:string;
 history:{runId:string;key:string;at:string}[];
 lifecycle?:{from:AnomalyStatus;to:AnomalyStatus;action:string;actor:string;at:string;evidence:string|null;role?:string}[];
}
export interface AnomalyResponse extends AnomalyScope {entries:AnomalyEntry[]}
export function isAnomalyResponse(value:unknown,scope:AnomalyScope):value is AnomalyResponse {
 return validateLegacy(value,scope)===true;
}
