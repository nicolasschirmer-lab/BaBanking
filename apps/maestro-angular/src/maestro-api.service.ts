import {readMaestro,MaestroReadCredential} from './maestro-transport.js';
import {isAnomalyResponse,AnomalyScope,AnomalyResponse} from './anomaly-contract.js';
import {isDashboardResponse,DashboardScope,DashboardResponse} from './dashboard-contract.js';
import {Injectable} from '@angular/core';
const statuses=['TERMINAL','READY_FOR_AUTHORIZED_STEP','RECONCILE_WITH_AUTHORIZATION','MANUAL_UNKNOWN_OUTCOME','MANUAL_STALE_CLAIM','MANUAL_RECEIPT_MISMATCH','INVALID'] as const;
export type RecoveryStatus=typeof statuses[number];
export interface RecoveryScope {tenantId:string;projectId:string;runId:string}
export interface RecoveryResponse extends RecoveryScope {status:RecoveryStatus}
@Injectable({providedIn:'root'})
export class MaestroApiService {
 async anomalies(scope:AnomalyScope,credential:MaestroReadCredential,signal?:AbortSignal):Promise<AnomalyResponse>{
  const initial={tenantId:scope.tenantId,projectId:scope.projectId};
  const data=await readMaestro('anomalies',initial,credential,signal);
  signal?.throwIfAborted();
  if(!isAnomalyResponse(data,initial))throw Error('SCOPE');
  return data;
 }
 async dashboard(scope:DashboardScope,credential:MaestroReadCredential,signal?:AbortSignal):Promise<DashboardResponse>{
  const initial={tenantId:scope.tenantId,projectId:scope.projectId};
  const data=await readMaestro('dashboard',initial,credential,signal);
  signal?.throwIfAborted();
  if(!isDashboardResponse(data,initial))throw Error('SCOPE');
  return data;
 }
 async recovery(scope:RecoveryScope,credential:MaestroReadCredential,signal?:AbortSignal):Promise<RecoveryResponse>{
  const initial={tenantId:scope.tenantId,projectId:scope.projectId,runId:scope.runId};
  const data=await readMaestro('recovery',initial,credential,signal,initial.runId) as RecoveryResponse;
  signal?.throwIfAborted();
  if(!data||data.tenantId!==initial.tenantId||data.projectId!==initial.projectId||data.runId!==initial.runId||!statuses.includes(data.status))throw Error('SCOPE');
  return data;
 }
}
