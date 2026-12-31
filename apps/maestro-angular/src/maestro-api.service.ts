import {readMaestro} from './maestro-transport';
import {isAnomalyResponse,AnomalyScope,AnomalyResponse} from './anomaly-contract';
import {isDashboardResponse,DashboardScope,DashboardResponse} from './dashboard-contract';
import {Injectable} from '@angular/core';
const statuses=['TERMINAL','READY_FOR_AUTHORIZED_STEP','RECONCILE_WITH_AUTHORIZATION','MANUAL_UNKNOWN_OUTCOME','MANUAL_STALE_CLAIM','MANUAL_RECEIPT_MISMATCH','INVALID'] as const;
export type RecoveryStatus=typeof statuses[number];
export interface RecoveryScope {tenantId:string;projectId:string;runId:string}
export interface RecoveryResponse extends RecoveryScope {status:RecoveryStatus}
@Injectable({providedIn:'root'})
export class MaestroApiService {
 async anomalies(scope:AnomalyScope,credential:string,signal?:AbortSignal):Promise<AnomalyResponse>{
  const data=await readMaestro('anomalies',scope,credential,signal);
  signal?.throwIfAborted();
  if(!isAnomalyResponse(data,scope))throw Error('SCOPE');
  return data;
 }
 async dashboard(scope:DashboardScope,credential:string,signal?:AbortSignal):Promise<DashboardResponse>{
  const data=await readMaestro('dashboard',scope,credential,signal);
  signal?.throwIfAborted();
  if(!isDashboardResponse(data,scope))throw Error('SCOPE');
  return data;
 }
 async recovery(scope:RecoveryScope,credential:string,signal?:AbortSignal):Promise<RecoveryResponse>{
  const data=await readMaestro('recovery',scope,credential,signal,scope.runId) as RecoveryResponse;
  signal?.throwIfAborted();
  if(!data||data.tenantId!==scope.tenantId||data.projectId!==scope.projectId||data.runId!==scope.runId||!statuses.includes(data.status))throw Error('SCOPE');
  return data;
 }
}
