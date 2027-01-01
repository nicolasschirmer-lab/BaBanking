// Shared, side-effect-free predicates. Keep business-specific constraints in callers.
export const isNonEmptyString=v=>typeof v==='string'&&v.trim().length>0;
export const isNonNegativeSafeInteger=v=>Number.isSafeInteger(v)&&v>=0;
