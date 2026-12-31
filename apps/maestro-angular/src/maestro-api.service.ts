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
  if(!credential||!scope.tenantId||!scope.projectId)throw Error('INVALID_REQUEST');
  signal?.throwIfAborted();
  const response=await fetch('/api/maestro/anomalies?'+new URLSearchParams({projectId:scope.projectId}),{headers:{Authorization:'Bearer '+credential},cache:'no-store',redirect:'error',signal});
  signal?.throwIfAborted();
  if(response.status===401||response.status===403)throw Error('FORBIDDEN');
  if(!response.ok)throw Error('UNAVAILABLE');
  const data:unknown=await response.json();
  signal?.throwIfAborted();
  if(!isAnomalyResponse(data,scope))throw Error('SCOPE');
  return data;
 }
 async dashboard(scope:DashboardScope,credential:string,signal?:AbortSignal):Promise<DashboardResponse>{
  if(!credential||!scope.tenantId||!scope.projectId)throw Error('INVALID_REQUEST');
  signal?.throwIfAborted();
  const response=await fetch('/api/maestro/dashboard?'+new URLSearchParams({projectId:scope.projectId}),{headers:{Authorization:'Bearer '+credential},cache:'no-store',redirect:'error',signal});
  signal?.throwIfAborted();
  if(response.status===401||response.status===403)throw Error('FORBIDDEN');
  if(!response.ok)throw Error('UNAVAILABLE');
  const data:unknown=await response.json();
  signal?.throwIfAborted();
  if(!isDashboardResponse(data,scope))throw Error('SCOPE');
  return data;
 }
 async recovery(scope:RecoveryScope,credential:string,signal?:AbortSignal):Promise<RecoveryResponse>{
  if(!credential||!scope.tenantId||!scope.projectId||!scope.runId)throw Error('INVALID_REQUEST');
  signal?.throwIfAborted();
  const params=new URLSearchParams({projectId:scope.projectId,runId:scope.runId});
  const response=await fetch('/api/maestro/recovery?'+params,{headers:{Authorization:'Bearer '+credential},cache:'no-store',redirect:'error',signal});
  signal?.throwIfAborted();
  if(response.status===401||response.status===403)throw Error('FORBIDDEN');
  if(!response.ok)throw Error('UNAVAILABLE');
  const data=await response.json() as RecoveryResponse;
  signal?.throwIfAborted();
  if(!data||data.tenantId!==scope.tenantId||data.projectId!==scope.projectId||data.runId!==scope.runId||!statuses.includes(data.status))throw Error('SCOPE');
  return data;
 }
}
