# ADR-001 — Orchestration modulaire
Statut : décision de conception, implémentation à réaliser.

Maestro est un moteur déterministe, indépendant des fournisseurs IA. Démarrer en monolithe modulaire. Les agents communiquent via contrats versionnés, sans accès direct aux données d'un autre projet. Chaque exécution porte projectId, runId, correlationId, version, état et références de preuves. Les corrections sont isolées sur branches dédiées ; qualification indépendante et aucune fusion automatique sans politique explicite.

États proposés : pending, running, blocked, failed, passed, cancelled. Les reprises doivent être idempotentes, les tentatives bornées, les transitions validées. Un résultat absent ou incomplet ne vaut jamais réussite.

Backlog : MAE-001 registre agents ; MAE-002 moteur ; MAE-003 contrats ; MAE-004 reprises ; MAE-005 historique ; MAE-006 permissions ; MAE-007 supervision ; MAE-008 capitalisation ; MAE-009 budgets ; MAE-010 API autonome ; MAE-011 indice de faisabilité fondé sur preuves et données manquantes explicites.

Priorité : stabiliser le multiprojet avant activation des agents. Aucun changement de pile technique sans audit du code existant.
