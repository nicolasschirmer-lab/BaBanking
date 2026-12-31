// Shared runtime validator; TypeScript supplies the UI contract.
// @ts-expect-error Legacy JavaScript module has no declaration file.
import {isDashboardResponse as validateLegacy} from '../../../src/contracts/maestro-api-validation.js';
export interface DashboardScope {tenantId:string;projectId:string}
export interface DashboardTask {runId:string;key:string;agent:'architecte'|'eclaireur'|'sentinelle';state:'pending'|'running'|'reconcile'|'completed';quality:'GO'|'NO_GO'|'UNDETERMINED';expectedCommit:string|null;receipt:string|null}
export interface DashboardResponse extends DashboardScope {tasks:DashboardTask[];totalTasks:number;counts:Record<DashboardTask['quality'],number>}
export function isDashboardResponse(value:unknown,scope:DashboardScope):value is DashboardResponse {
 return validateLegacy(value,scope)===true;
}
