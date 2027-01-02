import type {InputRow} from './compare.mjs';
export interface Allocation {adherentId:string;debtorId:string;currency:string;sourceId:string;targetId:string;amountMinor:string;residualMinor:string;status:'FULL'|'PARTIAL'}
export interface AllocationResult {allocations:Allocation[];anomalies:{adherentId:string;debtorId:string;currency:string;sourceId:string;code:string;signedAmountMinor?:string;unallocatedMinor?:string}[];balances:{adherentId:string;debtorId:string;currency:string;entryId:string;residualMinor:string}[]}
export function allocateCumulative(rows:InputRow[],context:{tenantId:string;completeHistory:boolean}):AllocationResult;
