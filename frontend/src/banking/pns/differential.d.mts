import type {InputRow} from './compare.mjs';
import type {AllocationResult} from './allocate.mjs';
export function allocateDifferential(before:InputRow[],after:InputRow[],context:{tenantId:string;completeHistory:boolean}):AllocationResult & {simulationOnly:true};
