# Maestro — Sprint 1 operational gates

Status: NO-GO operational. Simulated integration and regression are not production evidence.

| Gate | Required evidence |
|---|---|
| Agent transport | Authenticated dispatch to an approved real agent, scoped to tenant/project/anomaly/version/operation |
| Agent capability | Architecte produces diagnosis and repair evidence; Éclaireur executes independent tests; Sentinelle independently qualifies |
| Receipt | Verified identity, immutable execution reference, exact action correlation, explicit outcome |
| Recovery | Restart and uncertain dispatch do not duplicate external effects |
| Authorization | Real identity provider, scoped grants, revocation and audited control |
| Hosting | Approved service runtime, protected credentials, durable SQLite and backup |
| Scheduling | Fair bounded scans, observable failures, evidence polling, no blind retries |
| Qualification | Real end-to-end cycle including failed retest, correction and independent approval |

Existing feature-branch GitHub workflows execute tests, not autonomous AI agents. Manual workflow dispatch requires the workflow on the default branch. No default-branch changes, merge or publication are authorized.

Do not mark an anomaly repaired or qualified merely because a workflow completed. Do not send secrets or authorize external costs. Use simulated adapters until an approved real agent transport is available.

Next implementation: define the external anomaly-agent contract and qualify it against a controlled test double; then obtain operational evidence from an authorized environment.
