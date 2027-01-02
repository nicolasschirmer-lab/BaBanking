# QUA-02 — Quality reference engine
Status: proposed, unqualified. References BA #71, Architecte #9, Maestro #7, Sentinelle #26, Atlas #13.

## Model
Immutable published reference versions, typed DoR/DoD/environment gate, stable criterion IDs, mandatory/optional flags, evidence requirements, applicability rules, exception eligibility, editor-protected baseline. Tenant/project/team/sprint/PBI overlays can strengthen protected criteria, never weaken them. Resolve hierarchy deterministically; reject conflicts and unknown references. Pin effective version and tenant to each assessment.

## Assessment
States PASS, FAIL, UNKNOWN, NOT_APPLICABLE. Mandatory UNKNOWN or FAIL blocks readiness. N/A requires explicit applicability permission and justification; protected non-waivable criteria cannot be bypassed. Evidence must be bound to criterion, tenant, version and assessed artifact. Exceptions require authorized approver, reason, expiry and scope; expired or unauthorized exceptions block. Score is informational, separate from gate. Empty or invalid reference fails closed. Independent Sentinelle qualification remains necessary; no automatic merge or deployment.

## Integration
Pure TypeScript domain engine target, Angular adapter separate, server-side authorization via Citadel, Maestro consumes gate decision, Atlas receives summary and evidence pointers. No cross-tenant inheritance. Audit append-only events; no secrets or personal data in evidence metadata. No external paid calls.

## Acceptance
Protected baseline cannot be weakened; unknown mandatory blocks; optional failure affects score only; invalid N/A blocks; expired exception blocks; version pinning; tenant mismatch rejects; deterministic evaluation; missing evidence blocks; independent qualification. Implementation and tests pending.
