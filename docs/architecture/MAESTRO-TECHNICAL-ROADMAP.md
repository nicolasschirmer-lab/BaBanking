# Maestro — roadmap technique validée par le PO
31 décembre 2026. Priorité à la dette technique et à l'industrialisation; suspendre temporairement les enrichissements fonctionnels. Conserver les moteurs existants, migration Angular/TypeScript progressive. Aucun déploiement ni fusion autorisé par cette décision.

| PBI proposée | Sujet | Priorité | Sprint technique |
|---|---|---|---|
| TECH-MAE-001 | Persistance transactionnelle | P0 | 1 |
| TECH-MAE-002 | Reprise après incident | P0 | 1 |
| TECH-MAE-003 | OIDC/MFA | P0 | 1 |
| TECH-MAE-004 | Isolation multiclient serveur | P0 | 1 |
| TECH-MAE-005 | Connexion réelle des agents | P0 | 2 |
| TECH-MAE-006 | Protection des secrets | P0 | 1 |
| TECH-MAE-007 | Angular/TypeScript | P1 | 3 |
| TECH-MAE-008 | File durable | P1 | 2 |
| TECH-MAE-009 | Journal d'audit résistant aux altérations | P1 | 2 |
| TECH-MAE-010 | Charge/endurance | P1 | 4 |
| TECH-MAE-011 | Analyse statique/dépendances | P1 | 1 |
| TECH-MAE-012 | Sauvegarde/restauration | P1 | 4 |
| TECH-MAE-013 | OpenTelemetry | P2 | 4 |
| TECH-MAE-014 | Docker | P2 | 2 |
| TECH-MAE-015 | Documentation exploitation | P2 | 4 |

Sprint 5 : pilote client sous autorisation explicite. Chaque lot exige DCT/ADR, tests positifs et négatifs, preuve CI, qualification Sentinelle distincte. PostgreSQL proposé, choix final après ADR et benchmark. Réconcilier ces identifiants avec le backlog central BA avant création de doublons. MAE-020 à 025 restent au backlog; traiter les dépendances de sécurité nécessaires. Première action : persistance MAE-028 et reprise, avec contrôle de concurrence et tests de crash. État : roadmap approuvée, non implémentée; synchronisation centrale à réaliser. Référence qualification navigateur : 60/60 sur bc1fbfebf2f81d0f5d31ff224a580d7b4cabbf46, recette physique et production non qualifiées.

## Revue de conformité architecturale — 31 décembre 2026

Réutiliser les PBI TECH-MAE existantes, sans doublons. État de référence: audit 07 et adaptateur OIDC 90f6270. Les statuts sont provisoires et ne valent pas qualification indépendante.

| PBI | Écart à fermer | Critère de sortie |
|---|---|---|
| 001,002 | Persistance distribuée et reprise | ADR SQLite/PostgreSQL, benchmark, migrations, concurrence et reprise après panne vérifiées |
| 003,004,006 | OIDC/MFA réel, isolation et secrets | Fournisseur autorisé, bibliothèque verrouillée, callback sécurisé, recette multiclient négative, aucun secret exposé |
| 005,008 | Agents et file durable | Exécution réelle autorisée, idempotence, reprise et preuve de traitement |
| 007 | Angular/TypeScript | Parité fonctionnelle, session cookie, recette mobile et accessibilité, retrait progressif du frontend historique |
| 009 | Audit durable | Intégrité, traçabilité et contrôle des accès |
| 010,011,012 | Qualification | Charge, dépendances, sauvegarde/restauration réellement testées |
| 013,014,015 | Exploitation | OpenTelemetry, Docker, documentation et procédures vérifiées |

Cycle 8: identité et session Angular. Cycles suivants: persistance et agents, puis parité Angular et exploitation. Ordonnancement détaillé à ajuster aux dépendances et aux résultats CI. Gate transversal: revue ADR/DCT, preuves CI, qualification indépendante Sentinelle, mise à jour registre BA central avant clôture. Aucun déploiement ni fusion implicite. Synchronisation centrale à réaliser sans conflit avec l'automatisation existante.
