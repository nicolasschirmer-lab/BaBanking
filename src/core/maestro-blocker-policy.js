// Pure scheduling decision; never executes or authorizes work.
export function selectNextWork({items, blockers, attempted = [], now, maxAttempts = 5}) {
  if (!Array.isArray(items) || !Array.isArray(blockers) || !Array.isArray(attempted) ||
      !Number.isFinite(now) || !Number.isInteger(maxAttempts) || maxAttempts < 1)
    throw new TypeError('Invalid scheduling input');
  const seen = new Set(attempted);
  if (seen.size >= maxAttempts) return {status:'budget-exhausted'};
  const blocked = new Set(blockers.filter(b => b && b.resolved !== true).map(b => b.id));
  const candidates = items.filter(i => i && typeof i.id === 'string' &&
    i.authorized === true && i.ready === true && !seen.has(i.id) && !blocked.has(i.id) &&
    Array.isArray(i.dependencies) && i.dependencies.every(d => !blocked.has(d)));
  candidates.sort((a,b) => (Number.isFinite(a.priority)?a.priority:Infinity) -
    (Number.isFinite(b.priority)?b.priority:Infinity) || a.id.localeCompare(b.id));
  if (candidates.length) return {status:'selected', id:candidates[0].id};
  const retry = blockers.filter(b => b && b.resolved !== true && Number.isFinite(b.retryAt) && b.retryAt > now).map(b=>b.retryAt);
  return {status:'no-accessible-work', retryAt:retry.length?Math.min(...retry):null};
}
