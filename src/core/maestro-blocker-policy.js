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

// Portfolio planning only: availability is a snapshot, not a reservation.
export function selectPortfolioWork({items, blockers, attempted = [], now, maxAttempts = 5, completed, agents, environments}) {
  for (const list of [items, completed, agents, environments]) {
    if (!Array.isArray(list)) throw new TypeError('Invalid portfolio snapshot');
  }
  const done = new Set(completed);
  const unique = new Set();
  for (const item of items) {
    if (!item || typeof item.id !== 'string' || !item.id || unique.has(item.id))
      throw new TypeError('Invalid or duplicate work identifier');
    unique.add(item.id);
  }
  const eligible = items.map(item => ({
    ...item,
    ready: item.ready === true &&
      typeof item.projectId === 'string' && item.projectId.length > 0 &&
      Number.isFinite(item.priority) &&
      !done.has(item.id) &&
      Array.isArray(item.dependencies) && item.dependencies.every(id => typeof id === 'string' && done.has(id)) &&
      typeof item.agentId === 'string' && agents.filter(a => a?.id === item.agentId).length === 1 &&
      agents.some(a => a?.id === item.agentId && a.available === true) &&
      typeof item.environmentId === 'string' && environments.filter(e => e?.id === item.environmentId).length === 1 &&
      environments.some(e => e?.id === item.environmentId && e.available === true) &&
      item.financialCommitment === false
  }));
  return selectNextWork({items: eligible, blockers, attempted, now, maxAttempts});
}

// Strict resource compatibility for external portfolio snapshots; no implicit grants.
export function selectCompatiblePortfolioWork(snapshot) {
  const {items,agents,environments}=snapshot;
  if (![items,agents,environments].every(Array.isArray)) throw new TypeError('Invalid resource snapshot');
  const compatible=(resource,item)=>resource && Array.isArray(resource.projectIds) && resource.projectIds.includes(item.projectId);
  return selectPortfolioWork({...snapshot,items:items.map(item=>{
    if (!item || typeof item.id !== 'string') throw new TypeError('Invalid item');
    const agent=agents.find(a=>a?.id===item.agentId);
    const env=environments.find(e=>e?.id===item.environmentId);
    return {...item,ready:item.ready===true && compatible(agent,item) && compatible(env,item) &&
      Array.isArray(item.requiredSkills) && Array.isArray(agent?.skills) &&
      item.requiredSkills.every(skill=>typeof skill==='string' && skill.length>0 && agent.skills.includes(skill))};
  })});
}
