# QUA Angular screens — draft
BA #71. Lazy-loaded standalone Angular feature, existing design system, responsive and keyboard accessible. No deployment.

Routes (relative to quality): dashboard; references; references/:id/versions/:version; assessments/new; assessments/:id; exceptions; audit; methodology. Route guards are UX only; server authorizes every request. Tenant derived from trusted session; clear state on tenant switch.

Dashboard: counts by gate, pending exceptions, qualification separately; no cross-tenant aggregates. References: version history, draft/published state, protected criteria locked, compare versions, explicit publish confirmation. Assessment: choose artifact and pinned reference, four criterion states, evidence pointer, N/A justification, blocking reasons, score informational; save via API. Exceptions: request, reason, expiry, independent approver, server eligibility and revocation; no automatic override. Audit: read-only filtered timeline with pagination. Methodology: official French Scrum Guide link, version and source, distinguish DoR as complementary practice; embedded copy only after license review.

Contextual help: short tooltip, detailed contextual explanation, métier guide; explain evidence, protected criteria, score vs gate, expiry, and qualification. Synthetic demo only, clearly marked; no live writes in demo. Loading, empty, forbidden, conflict, offline and validation states; no sensitive data in logs or persistent browser storage. Accessible labels, focus management, mobile cards instead of wide tables.

Acceptance: keyboard and responsive tests, tenant switch, unauthorized route/API, protected criterion, pinned version, missing evidence, expired exception, no automatic GO, demo isolation. API schemas and actual Angular implementation pending. Independent Sentinelle qualification required.
