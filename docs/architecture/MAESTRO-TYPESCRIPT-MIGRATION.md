# Maestro — Préparation TypeScript / Angular
TECH-ANG-001 à 004. Audit initial : package.json ne déclare ni dependencies ni devDependencies. Les dépendances installées par CI et les imports externes restent à inventorier.
## Stratégie
- Sprint 2 : inventaire imports, versions Node/SQLite et CI, contrats API, baseline IQC.
- Sprint 3 : typage progressif JSDoc puis TypeScript strict sur contrats et DTO, séparation navigateur/serveur, tests de compatibilité.
- Sprint 4 : pilote Angular supervision/anomalies, design system commun, lazy loading, parité fonctionnelle et responsive.
- Conserver le moteur métier Node/SQLite indépendant du frontend.
- Épingler les versions et lockfile lors de l'introduction des dépendances; audit licences et vulnérabilités.
- Mesurer taille bundle, p50/p95, mémoire, démarrage et non-régression sur données identiques.
- Architecte valide la conception; Éclaireur teste; Sentinelle qualifie. Rollback documenté.
Aucune installation, migration effective, mesure de performance ni publication réalisée par ce document.
