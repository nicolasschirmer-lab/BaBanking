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
export interface AnomaliesDto extends ScopeDto { entries: AnomalyDto[] }
export interface SupervisionDto extends ScopeDto {
 status: SupervisionStatusDto; history: SchedulerEventDto[]; agents?: AgentSummaryDto[]; telemetry?: AgentTelemetryDto[];
}
export interface SupervisionControlDto extends ScopeDto { changed: boolean; status: SupervisionStatusDto }

export type SupervisedAgent = TaskAgent | 'maestro';
export interface SupervisionStatusDto { active: boolean; inFlight: boolean; intervalMs: number; journalHealthy: boolean; telemetryHealthy: boolean; closed: boolean }
export type SchedulerEventDto = {at: string; state: 'completed'; processed: number} | {at: string; state: 'blocked'; reason: 'FORBIDDEN'} | {at: string; state: 'failed'; reason: 'SCHEDULER_TICK_FAILED'};
export interface AgentSummaryDto { agent: SupervisedAgent; configured: boolean; availability: 'unknown'; reserved: number; claimed: number; completed: number; lastMissionAt: string | null }
export interface AgentTelemetryDto { agent: SupervisedAgent; communications: number; errors: number; communicationSuccessRate: number | null; meanResponseMs: number | null; lastCommunicationAt: string | null }

export type AnomalyStatus = 'open' | 'diagnosing' | 'retesting' | 'qualifying' | 'qualified' | 'closed';
export interface AnomalyOccurrenceDto { runId: string; key: string; at: string }
export type AnomalyTransitionDto = {from: AnomalyStatus; to: AnomalyStatus; actor: string; at: string} & ({action: 'recurrence'; evidence: null} | {action: 'diagnose' | 'repair' | 'pass' | 'fail' | 'approve' | 'reject' | 'close'; role: SupervisedAgent; evidence: string});
export interface AnomalyDto extends ScopeDto { id: string; agent: string; code: string; category: string; status: AnomalyStatus; assignee: SupervisedAgent | null; occurrences: number; firstSeen: string; lastSeen: string; history: AnomalyOccurrenceDto[]; lifecycle?: AnomalyTransitionDto[]; version: number }

/** Sensitive credential: never log or persist in browser storage. */
export interface LoginResponseDto { token: string; expiresAt: number }
