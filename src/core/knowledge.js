// Pure knowledge engine. No UI or persistence side effects.
export function validateKnowledge(data) {
  const errors = [], ids = new Set();
  const validText = x => typeof x === 'string' && x.trim().length > 0;
  function check(item, pattern, field, context) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) { errors.push(context + ': invalid object'); return false; }
    if (!validText(item.id) || !pattern.test(item.id)) errors.push(context + ': invalid id');
    else if (ids.has(item.id)) errors.push(context + ': duplicate id ' + item.id);
    else ids.add(item.id);
    if (!validText(item[field])) errors.push(context + ': missing ' + field);
    return true;
  }
  if (!data || data.schemaVersion !== 1 || !validText(data.domain) || !Array.isArray(data.features) || !data.features.length) return ['Invalid or empty knowledge catalog'];
  for (const f of data.features) {
    if (!check(f, /^AFF-\d{3}$/, 'title', 'feature')) continue;
    if (!validText(f.source)) errors.push(f.id + ': missing source');
    for (const [key, pattern] of [['rules', /^RG-(AFF|FROT)-\d{3}$/], ['tests', /^TC-(AFF|FROT)-\d{3}$/]]) {
      if (!Array.isArray(f[key]) || !f[key].length) { errors.push(f.id + ': missing ' + key); continue; }
      for (const item of f[key]) check(item, pattern, 'description', f.id + '/' + key);
    }
  }
  return errors;
}
export function generateKnowledgeDraft(data, featureIds) {
  const errors = validateKnowledge(data);
  if (errors.length) throw new Error(errors.join('; '));
  if (!Array.isArray(featureIds) || !featureIds.length || featureIds.some(id => typeof id !== 'string')) throw new Error('Select at least one valid feature');
  const selected = new Set(featureIds);
  const features = data.features.filter(f => selected.has(f.id));
  if (features.length !== selected.size) throw new Error('Unknown feature reference');
  return {
    domain: data.domain,
    status: 'draft',
    traceability: 'feature-level',
    requirements: features.map(f => ({ref: f.id, text: f.title, source: f.source, status: 'draft'})),
    rules: features.flatMap(f => f.rules.map(r => ({ref: r.id, featureRef: f.id, text: r.description, source: f.source, status: 'draft'}))),
    tests: features.flatMap(f => f.tests.map(t => ({ref: t.id, featureRef: f.id, description: t.description, inputs: t.inputs ? JSON.parse(JSON.stringify(t.inputs)) : null, status: 'not-run', source: f.source})))
  };
}
