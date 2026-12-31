# ADR — Architecture cible Maestro V2

Statut : cible approuvée par le PO le 31 décembre 2026. Mise en œuvre progressive, non qualifiée globalement.

Angular/TypeScript, backend Node.js 24 LTS, monolithe modulaire, API REST, OIDC/MFA et cookies HttpOnly, isolation multiclient, agents Éclaireur/Architecte/Sentinelle, file durable, journal d'audit, SQLite local et PostgreSQL central proposé sous réserve d'ADR et benchmark, Docker, OpenTelemetry, GitHub CI/CD, Playwright. Atlas pilote le portefeuille; BA Banking Assistant centralise les livrables et backlogs. Sentinelle conserve une qualification indépendante.

Référence de mise en œuvre: MAESTRO-TECHNICAL-ROADMAP.md, TECH-MAE-001 à 015. Préserver les moteurs existants; tout écart motivé par ADR/DCT. Critères de clôture: tests, preuves CI, qualification indépendante, synchronisation centrale. Aucun merge, déploiement, coût ou changement métier autorisé implicitement. Synchronisation centrale encore à effectuer.
