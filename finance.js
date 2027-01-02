// Backwards-compatible public entry point: legacy toolbox and new consumers share one engine.
export {FINANCE_ENGINE_VERSION,payment,taeg,amortize,factoring,simpleAnnualInterest,simulateCredit,simulateInvoiceFinancing} from './src/core/finance-engine.js';
