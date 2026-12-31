/** Initial API contracts; runtime validation remains required. */
export interface ScopeDto { tenantId: string; projectId: string }
export interface ApiErrorDto { error: string }
export interface LoginRequestDto { assertion: string }
export interface LogoutResponseDto { ok: true }
export type TaskAgent = 'architecte' | 'eclaireur' | 'sentinelle';
export type TaskState = 'pending' | 'running' | 'reconcile' | 'completed';
export type Quality = 'GO' | 'NO_GO' | 'UNDETERMINED';
export interface TaskDto {
 runId: string; key: string; agent: TaskAgent; state: TaskState;
 quality: Quality; expectedCommit: string | null; receipt: string | null;
}
export interface DashboardDto extends ScopeDto {
 totalTasks: number; counts: Record<Quality, number>; tasks: TaskDto[];
}
/** Nested payloads deliberately remain unknown until their schemas are audited. */
export interface AnomaliesDto extends ScopeDto { entries: unknown[] }
export interface SupervisionDto extends ScopeDto {
 status: unknown; history: unknown[]; agents?: unknown[]; telemetry?: unknown[];
}
export interface SupervisionControlDto extends ScopeDto { changed: boolean; status: unknown }
