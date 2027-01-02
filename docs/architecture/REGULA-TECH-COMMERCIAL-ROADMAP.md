# Regula — roadmap technique et commerciale 2027

Validation PO des préconisations Tech Lead. Priorité banque et crypto-actifs. T1 fiabilisation du corpus (REG-042, REG-040, REG-025, REG-027, REG-009), stockage et sécurité ; T2 recherche, veille et conformité ; T3 intégration et API pilote ; T4 industrialisation après qualification. Les numéros ci-dessous désignent des lots indicatifs, pas des dates garanties. Conserver SQLite pour développement, migration PostgreSQL progressive, Angular/TypeScript frontend, API Node/TypeScript, stockage objet compatible S3. Aucun engagement financier, aucune production. Distinguer textes publics et enrichissements, vérifier droits de réutilisation, revue juridique et métier obligatoire avant activation des règles. Tarifs hypothétiques à valider par pilote. Les PBI complètent les existantes sans les remplacer ; réutiliser REG-030,032,016,008,004,005,012–014,034 pour éviter doublons. DCT et tests Sentinelle à produire pour chaque lot.

| PBI | Objet | Priorité | Lot | Critères |
|---|---|---|---|---|
| TECH-REG-001 | Migration progressive PostgreSQL | P0 | 1 | Migration rejouable SQLite, parité, rollback, isolation |
| TECH-REG-002 | Archivage original compatible S3 | P0 | 1 | Empreintes, provenance, droits de réutilisation, rétention |
| TECH-REG-003 | Versionnement bitemporel | P0 | 1 | Dates effectives et connaissance, tests historiques |
| TECH-REG-004 | Recherche hybride PostgreSQL FTS et pgvector | P1 | 2 | Benchmark pertinence, citations, filtres temporels |
| TECH-REG-005 | Assistant RAG réglementaire | P1 | 2 | Citations vérifiables, abstention, protection injection, coûts |
| TECH-REG-006 | Graphe de dépendances réglementaires | P1 | 2 | Liens versionnés et analyse impact explicable |
| TECH-REG-007 | Sauvegarde et restauration | P0 | 1 | Restauration testée, chiffrement, objectifs RPO/RTO |
| TECH-REG-008 | Ancrage facultatif Nexus | P2 | 3 | Simulation sans frais, confidentialité, preuve indépendante |
| REG-COM-001 | Recherche réglementaire intelligente | P1 | 2 | Recherche par concept, juridiction, date, article |
| REG-COM-002 | Chat réglementaire spécialisé | P1 | 2 | Réponses sourcées, limites explicites, revue métier |
| REG-COM-003 | Veille personnalisée | P1 | 2 | Filtres client, alertes dédupliquées, fraîcheur |
| REG-COM-004 | Comparateur réglementaire | P1 | 2 | Diff avant/après, dates, exceptions, revue |
| REG-COM-005 | Contrôle automatisé de conformité | P0 | 2 | Règles approuvées uniquement, tests frontières, indéterminé |
| REG-COM-006 | Analyse impact SI et intégration agents | P1 | 3 | Candidats BA, traçabilité Maestro, qualification Sentinelle |
| REG-COM-007 | API Regulatory Data as a Service | P1 | 3 | API versionnée, quotas, isolation, licences, pilote |
