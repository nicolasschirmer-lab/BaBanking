import {isAnomalyResponse,AnomalyScope,AnomalyResponse} from './anomaly-contract';
import {isDashboardResponse,DashboardScope,DashboardResponse} from './dashboard-contract';
import {Injectable} from '@angular/core';
const statuses=['TERMINAL','READY_FOR_AUTHORIZED_STEP','RECONCILE_WITH_AUTHORIZATION','MANUAL_UNKNOWN_OUTCOME','MANUAL_STALE_CLAIM','MANUAL_RECEIPT_MISMATCH','INVALID'] as const;
export type RecoveryStatus=typeof statuses[number];
export interface RecoveryScope {tenantId:string;projectId:string;runId:string}
export interface RecoveryResponse extends RecoveryScope {status:RecoveryStatus}
@Injectable({providedIn:'root'})
export class MaestroApiService {
 private async read(endpoint:'anomalies'|'dashboard'|'recovery',scope:DashboardScope,credential:string,signal?:AbortSignal,runId?:string):Promise<unknown>{
  if(!credential||!scope.tenantId||!scope.projectId||(endpoint==='recovery'&&!runId))throw Error('INVALID_REQUEST');
  signal?.throwIfAborted();
  const params=new URLSearchParams({projectId:scope.projectId});
  if(endpoint==='recovery'&&runId)params.set('runId',runId);
  const response=await fetch('/api/maestro/'+endpoint+'?'+params,{headers:{Authorization:'Bearer '+credential},cache:'no-store',redirect:'error',signal});
  signal?.throwIfAborted();
  if(response.status===401||response.status===403)throw Error('FORBIDDEN');
  if(!response.ok)throw Error('UNAVAILABLE');
  const data:unknown=await response.json();
  signal?.throwIfAborted();
  return data;
 }
 async anomalies(scope:AnomalyScope,credential:string,signal?:AbortSignal):Promise<AnomalyResponse>{
  const data=await this.read('anomalies',scope,credential,signal);
  signal?.throwIfAborted();
  if(!isAnomalyResponse(data,scope))throw Error('SCOPE');
  return data;
 }
 async dashboard(scope:DashboardScope,credential:string,signal?:AbortSignal):Promise<DashboardResponse>{
  const data=await this.read('dashboard',scope,credential,signal);
  signal?.throwIfAborted();
  if(!isDashboardResponse(data,scope))throw Error('SCOPE');
  return data;
 }
 async recovery(scope:RecoveryScope,credential:string,signal?:AbortSignal):Promise<RecoveryResponse>{
  const data=await this.read('recovery',scope,credential,signal,scope.runId) as RecoveryResponse;
  signal?.throwIfAborted();
  if(!data||data.tenantId!==scope.tenantId||data.projectId!==scope.projectId||data.runId!==scope.runId||!statuses.includes(data.status))throw Error('SCOPE');
  return data;
 }
}
