# ADR — Historical orphan resolution
Status: proposed technical design; no release enabled.

Historical leases without execution_state must remain held until authoritative execution identity is reconstructed. A STOPPED observation alone is insufficient. Expiry is never proof.

## Trust boundaries
- Independent authenticated runner observer supplies evidence bound to token, work, agent, environment, execution identity, observation time, issuer and unique evidence ID.
- Verify signature, issuer, audience, freshness, key status and authoritative execution identity before persistence. Store digest and minimal provenance, not secrets.
- A separate authorized controller approves the exact evidence and reservation; approval has expiry and is single-use. No financial authorization is implied.
- Unknown identity, unavailable verifier, contradictory observations or expired evidence: HOLD.

## Persistence and transaction
Use a dedicated evidence ledger and approval ledger with unique issuer/evidence ID, immutable reservation binding, and audit history. Lock the lease first, recheck all identities and absence of execution_state, verify unconsumed unexpired approval and evidence, consume approval and record a resolution tombstone atomically with deletion. A competing registration or release must fail closed. No direct table mutation by runtime roles.
A verified stopped execution must be fenced against restart before release; if the runner cannot provide that guarantee, HOLD. Do not implement release until the real runner trust contract and fencing semantics are qualified.

## Qualification
Test replay, wrong tenant/identity, stale evidence, forged evidence, missing approval, concurrent consumption, concurrent registration, rollback, observer outage, restart race and audit integrity. Existing reservation and execution tests must remain green. Independent Sentinelle verdict required before merge/deployment.
