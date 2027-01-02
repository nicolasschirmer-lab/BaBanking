export type InputRow = Record<string,string>;
export interface CanonicalRow {adherentId:string;debtorId:string;currency:string;entryId:string;kind:'invoice'|'credit'|'payment'|'adjustment';signedAmountMinor:string;invoiceReference:string|null}
export interface Comparison {tenantId:string;mode:string;rows:{key:string;status:'added'|'removed'|'modified'|'unchanged';before:CanonicalRow|null;after:CanonicalRow|null;deltaMinor:string;anomaly:string|null}[];totals:{currency:string;opening:string;closing:string;added:string;removed:string;modified:string;balanced:boolean}[]}
export function compareSnapshots(before:InputRow[],after:InputRow[],context:{mode:string;tenantId:string}):Comparison;
