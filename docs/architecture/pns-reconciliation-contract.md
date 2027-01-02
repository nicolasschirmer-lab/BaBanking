# PNS reconciliation — proposed contract
Refs #67, #70, Architecte #8. Status: proposed, not implemented.

## Input
Two snapshots with explicit mode cumulative or open-items, dates J-1 < J, tenant scope supplied by trusted context, configurable versioned mapping. Canonical row: adherentId, debtorId, currency, entryId, kind (invoice, credit, payment, adjustment), signedAmountMinor (integer string), invoiceReference optional. Currency scale validated; no floating point. Reject duplicates per tenant/adherent/debtor/currency/entryId and invalid rows before processing. Never match across scope or currency.

## Comparison
Compare canonical keys; emit unchanged, added, removed, modified with before/after and signed delta. Verify opening + additions - removals + modification deltas = closing per currency. Open-item disappearance is unexplained unless supported by evidence; no inferred payment.

## Allocation
Cumulative mode: allocate eligible credits against explicitly referenced invoices, deterministic order by entry date then ID; cap by outstanding amount; preserve unallocated remainder. Ambiguous references, orphan credits, excess and ineligible adjustments are anomalies. Opening allocations and reversals must be reconciled before incremental processing; otherwise report unsupported. Open-items mode requires separate payment evidence before allocation. No automatic fuzzy matching.

## Output
Comparison rows, allocation rows (source ID, target ID, amount minor, currency, residual, status), anomalies, per-currency control totals, mapping version and input fingerprints. CSV export neutralizes formula injection in text fields. Local processing preferred; no external calls or persistence by default. Angular adapter separate from pure engine. Demo data synthetic.

## Acceptance
Duplicate rejection; partial/full payment; credit note; excess; orphan; same reference across debtors/currencies; modification/removal; deterministic replay; exact conservation; invalid inputs; open-item disappearance not treated as payment. Independent Sentinelle qualification required. No merge or deployment. Mercure second pilot before extracting standalone package.
