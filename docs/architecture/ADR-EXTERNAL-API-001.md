# ADR-EXTERNAL-API-001 — Autonomie et API externes
Statut : accepté par le sponsor, 2027-01-01. Priorité P0.
## Architecture
Chaque brique expose ses capacités métier pertinentes via une API HTTPS versionnée, documentée OpenAPI, exploitable sans BA Assistant ni gateway commune. Gateway facultative. Pour les sites purement éditoriaux, documenter le périmètre pertinent ou la non-applicabilité motivée.
Déploiement, données, versions et tests indépendants. Connecteurs interchangeables, aucun accès direct aux bases des autres briques.
## DCT transverse
OAuth2 client credentials pour machine-à-machine, validation issuer/audience/expiration/scopes, isolation tenant, quotas, erreurs normalisées, journalisation et corrélation. Webhooks signés et idempotence si traitements asynchrones. Contrats et compatibilité versionnés. Aucun secret dans les dépôts.
Dans notre écosystème, MERCURE reste obligatoire pour tout engagement financier, accord préalable explicite du sponsor, refus par défaut si coût inconnu ou contrôle indisponible. Aucun coût engagé sans accord.
## Recette Sentinelle
Prouver appel externe direct sans gateway ni BA, refus sans identité ou scope, isolation inter-tenant, quotas, compatibilité du contrat, mode intégré et indisponibilité des dépendances. Tests de non-régression et preuves CI. Pas de fusion ni déploiement sans qualification.
## Backlog
P0 par projet : inventaire des interfaces, contrat OpenAPI, implémentation et qualification autonome/intégrée. Architecte maintient la doctrine ; Sentinelle définit les profils ; Atlas suit les dépendances ; BA consolide les preuves.
Les API ne sont pas déclarées opérationnelles par cette décision.
