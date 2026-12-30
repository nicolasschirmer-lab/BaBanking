import {generateKnowledgeDraft} from './knowledge.js';

export function generateRecipeBook(data, featureIds) {
  const draft = generateKnowledgeDraft(data, featureIds);
  return {
    title: 'Cahier de recette — ' + draft.requirements.map(r => r.text).join(' / '),
    domain: draft.domain, status: 'draft', traceability: 'feature-level',
    cases: draft.tests.map(t => ({
      id: t.ref, featureRef: t.featureRef, source: t.source,
      objective: t.description,
      preconditions: [], inputs: t.inputs,
      steps: [], expectedResults: [],
      sourceScenario: t.description,
      candidateRuleRefs: draft.rules.filter(r => r.featureRef === t.featureRef).map(r => r.ref),
      confirmedRuleRefs: [], priority: null,
      reviewRequired: true, executionStatus: 'not-run',
      actualResult: null, evidence: [], anomalyRefs: []
    }))
  };
}

export function reviewRecipeCase(item) {
  const errors = [];
  if (!item || typeof item !== 'object') return ['Invalid case'];
  const populated = v => Array.isArray(v) && v.length > 0 && v.every(x => typeof x === 'string' && x.trim());
  for (const field of ['preconditions','steps','expectedResults','confirmedRuleRefs']) {
    if (!populated(item[field])) errors.push('Missing or invalid ' + field);
  }
  if (!['P1','P2','P3'].includes(item.priority)) errors.push('Missing priority');
  if (Array.isArray(item.confirmedRuleRefs) && (!Array.isArray(item.candidateRuleRefs) || item.confirmedRuleRefs.some(r => !item.candidateRuleRefs.includes(r)))) errors.push('Unknown rule reference');
  if (item.reviewRequired !== false) errors.push('Review pending');
  return errors;
}
