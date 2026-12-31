import { createHash } from 'node:crypto';

const clone = x => structuredClone(x);
export const sha256 = x => createHash('sha256').update(x, 'utf8').digest('hex');
const assert = (ok, message) => { if (!ok) throw new Error(message); };
const text = v => typeof v === 'string' && v.trim().length > 0;
const date = v => {
  assert(typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v), 'Date ISO attendue');
  const d = new Date(v + 'T00:00:00Z');
  assert(!Number.isNaN(d.getTime()) && d.toISOString().slice(0,10) === v, 'Date inexistante');
  return v;
};
const officialHosts = ['legifrance.gouv.fr', 'banque-france.fr', 'eur-lex.europa.eu', 'economie.gouv.fr', 'service-public.fr', 'service-public.gouv.fr', 'cnil.fr'];
const isOfficial = uri => {
  try {
    const u = new URL(uri);
    return u.protocol === 'https:' && !u.username && !u.password && !u.port &&
      officialHosts.some(h => u.hostname === h || u.hostname.endsWith('.' + h));
  } catch { return false; }
};
const scopeKey = s => JSON.stringify([s.jurisdiction, s.domain, s.product, s.segment, s.event]);
const validateScope = s => assert(s && ['jurisdiction','domain','product','segment','event'].every(k => text(s[k])), 'Périmètre incomplet');
const keyOf = (id, version) => JSON.stringify([id, version]);
const overlap = (a,b) => (!a.end || b.start < a.end) && (!b.end || a.start < b.end);
const statuses = ['DRAFT','PROPOSED','QUALIFIED','APPROVED','REJECTED'];
const allowedTransitions = {
  DRAFT: ['PROPOSED','REJECTED'], PROPOSED:['QUALIFIED','REJECTED'],
  QUALIFIED:['APPROVED','REJECTED'], APPROVED:[], REJECTED:[]
};
export class Regula {
  #evidence = new Map();
  #rules = new Map();
  #audit = [];
  #write(action, details) { this.#audit.push({ seq: this.#audit.length+1, action, ...clone(details) }); }
  addEvidence({id, kind, url, title, observedOn, publishedOn, content}) {
    assert(text(id) && text(title) && text(content), 'Justificatif incomplet');
    assert(!this.#evidence.has(id), 'Justificatif déjà enregistré');
    assert(['DEMO','OFFICIAL'].includes(kind), 'Type de source inconnu');
    date(observedOn); date(publishedOn);
    assert(publishedOn <= observedOn, 'Publication postérieure à la collecte');
    if (kind === 'OFFICIAL') assert(isOfficial(url), 'Source hors liste officielle');
    else assert(url === null, 'Une source fictive ne doit pas imiter une source officielle');
    const item = {id,kind,url,title,observedOn,publishedOn,content,digest:sha256(content)};
    this.#evidence.set(id,item);
    this.#write('EVIDENCE_ADDED',{id,digest:item.digest});
    return clone(item);
  }
  draft({id,version,scope,start,end=null,supersedes=null,evidenceId,description,applications,condition,author}) {
    assert(text(id) && Number.isSafeInteger(version) && version>0 && text(author) && text(description), 'Règle incomplète');
    validateScope(scope); date(start); if(end!==null) { date(end); assert(start<end,'Période vide ou inversée'); }
    const evidence = this.#evidence.get(evidenceId);
    assert(evidence,'Source absente');
    assert(Array.isArray(applications) && applications.length && applications.every(text), 'Applications impactées absentes');
    assert(condition && text(condition.field) && text(condition.unit) && ['LTE','GTE','EQ'].includes(condition.op) && Number.isSafeInteger(condition.limit), 'Condition non supportée');
    assert(supersedes===null || (Number.isSafeInteger(supersedes) && supersedes>0 && supersedes<version),'Prédécesseur invalide');
    const key = keyOf(id,version);
    assert(!this.#rules.has(key),'Version déjà enregistrée');
    const record = {id,version,scope:clone(scope),start,end,supersedes,evidenceId,evidenceDigest:evidence.digest,description,applications:[...new Set(applications)],condition:clone(condition),author,status:'DRAFT',history:[]};
    this.#rules.set(key,record); this.#write('RULE_DRAFTED',{id,version,author});
    return clone(record);
  }
  transition({id,version,to,actor,role,on,note,tests=[]}) {
    const rule = this.#rules.get(keyOf(id,version));
    assert(rule,'Règle inconnue'); date(on);
    assert(text(actor) && text(note) && statuses.includes(to), 'Décision incomplète');
    assert(allowedTransitions[rule.status].includes(to),'Transition interdite');
    const evidence = this.#evidence.get(rule.evidenceId);
    assert(on >= evidence.observedOn && (!rule.history.length || on >= rule.history.at(-1).on), 'Chronologie invalide');
    if(to==='PROPOSED') assert(role==='ANALYST','Proposition réservée à l’analyste');
    if(to==='QUALIFIED') {
      assert(role==='QA' && actor!==rule.author,'Qualification indépendante requise');
      assert(Array.isArray(tests) && tests.length>0 && tests.every(t=>text(t.id)&&t.result==='PASS') && new Set(tests.map(t=>t.id)).size===tests.length,'Tests réussis et traçables requis');
    }
    if(to==='APPROVED') {
      assert(role==='LEGAL_REVIEWER' && actor!==rule.author && actor!==rule.history.find(h=>h.to==='QUALIFIED')?.actor,'Validation métier/réglementaire indépendante requise');
      const siblings=[...this.#rules.values()].filter(r=>r.status==='APPROVED' && r.id===rule.id && scopeKey(r.scope)===scopeKey(rule.scope));
      const ancestorVersions=new Set();
      if(rule.supersedes!==null){
        const previous=siblings.find(r=>r.version===rule.supersedes);
        assert(previous && previous.start<rule.start && (!previous.end||rule.start<=previous.end),'Prédécesseur non applicable');
        assert(!siblings.some(r=>r.supersedes===previous.version),'Prédécesseur déjà remplacé');
        let ancestor=previous;
        while(ancestor){ancestorVersions.add(ancestor.version);ancestor=siblings.find(r=>r.version===ancestor.supersedes);}
      }
      assert(!siblings.some(r=>!ancestorVersions.has(r.version) && overlap(r,rule)),'Chevauchement de versions actives');
    }
    if(to==='REJECTED') assert(['ANALYST','QA','LEGAL_REVIEWER'].includes(role),'Rejet non autorisé');
    rule.status=to; rule.history.push({to,actor,role,on,note,tests:clone(tests)});
    this.#write('TRANSITION',{id,version,to,actor,role,on,note});
    return clone(rule);
  }
  getRule(id,version) { const r=this.#rules.get(keyOf(id,version)); return r?clone(r):null; }
  listRules() { return clone([...this.#rules.values()]); }
  snapshot() { return clone({evidence:[...this.#evidence.values()], rules:[...this.#rules.values()],audit:this.#audit}); }
  impact(evidenceId) {
    assert(this.#evidence.has(evidenceId),'Justificatif inconnu');
    const rules = this.listRules().filter(r=>r.evidenceId===evidenceId);
    return {evidenceId, rules:rules.map(({id,version,status})=>({id,version,status})), applications:[...new Set(rules.flatMap(r=>r.applications))].sort()};
  }
  evaluate({id,scope,eventDate,knownOn,values,mode}) {
    validateScope(scope); date(eventDate); date(knownOn);
    const unknown = reason => ({decision:'INDETERMINATE',reason});
    if (mode!=='DEMO') return unknown('PRODUCTION_DISABLED');
    const known=this.listRules().filter(r=>r.id===id && scopeKey(r.scope)===scopeKey(scope) &&
      r.status==='APPROVED' && r.start<=eventDate &&
      r.history.find(h=>h.to==='APPROVED')?.on<=knownOn);
    const replaced=new Set(known.map(r=>r.supersedes).filter(x=>x!==null));
    const matches=known.filter(r=>!replaced.has(r.version) && (!r.end||eventDate<r.end));
    if(matches.length!==1) return unknown(matches.length?'AMBIGUOUS_RULE':'NO_APPROVED_RULE');
    const r=matches[0], e=this.#evidence.get(r.evidenceId), c=r.condition;
    if(e.kind!=='DEMO') return unknown('OFFICIAL_RULE_EXECUTION_DISABLED');
    const v=values && Object.hasOwn(values,c.field) ? values[c.field] : undefined;
    if(!v || v.unit!==c.unit || !Number.isSafeInteger(v.value)) return unknown('MISSING_OR_INVALID_INPUT');
    const pass=c.op==='LTE'?v.value<=c.limit:c.op==='GTE'?v.value>=c.limit:v.value===c.limit;
    return {decision:pass?'PASS':'ALERT',demo:true,id:r.id,version:r.version,eventDate,knownOn,sourceId:e.id,sourceDigest:e.digest,field:c.field,unit:c.unit,actual:v.value,limit:c.limit,operator:c.op};
  }
}
