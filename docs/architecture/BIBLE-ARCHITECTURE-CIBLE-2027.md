# Bible architecture cible — portefeuille 2027

Validation PO des 15 préconisations Tech Lead. Socle transverse, application proportionnée par produit; exceptions motivées ADR/DCT. Angular/TypeScript frontend progressif, API Node/TypeScript si adaptée, monolithe modulaire hexagonal, PostgreSQL cible et SQLite local, pgvector si besoin, stockage objet, API Gateway et IAM commun, événements durables, Maestro/Architecte/Éclaireur/Sentinelle/Atlas, Nexus facultatif, crypto-agilité. Pas de Kubernetes ni microservices systématiques. Pas de dépense ni production sans autorisation. Séparation des données, identités et permissions par tenant; aucune activation juridique automatique. Les composants partagés restent optionnels pour les produits autonomes lorsque justifié.

| PBI | Objet | Priorité | Lot | Critères |
|---|---|---|---|---|
| ARCH-2027-001 | Multi-tenant et isolation | P0 | 1 | Tests inter-tenant, isolation données, quotas |
| ARCH-2027-002 | API First et OpenAPI | P0 | 1 | Contrats versionnés, tests compatibilité |
| ARCH-2027-003 | Architecture modulaire hexagonale | P0 | 1 | Ports/adaptateurs, dépendances contrôlées |
| ARCH-2027-004 | Événements et files durables | P1 | 2 | Outbox, idempotence, reprise, ordre explicite |
| ARCH-2027-005 | IAM central OIDC SSO MFA | P0 | 1 | Identité réelle, révocation, isolation |
| ARCH-2027-006 | Gestion des secrets | P0 | 1 | Rotation, accès minimal, absence secrets journaux |
| ARCH-2027-007 | AI Gateway multi-fournisseurs | P1 | 2 | Adaptateurs, confidentialité, budgets, évaluation |
| ARCH-2027-008 | FinOps et coûts unitaires | P1 | 2 | Mesures par tenant, plafonds, alertes |
| ARCH-2027-009 | Observabilité OpenTelemetry | P1 | 2 | Traces, métriques, journaux corrélés sans données sensibles |
| ARCH-2027-010 | Data lineage | P0 | 1 | Provenance versionnée jusqu'à décision et preuve |
| ARCH-2027-011 | Data governance | P0 | 1 | Classification, rétention, droits, qualité |
| ARCH-2027-012 | Infrastructure as Code | P1 | 3 | Environnements reproductibles, rollback |
| ARCH-2027-013 | Feature flags | P1 | 2 | Activation par tenant, audit, retrait sûr |
| ARCH-2027-014 | Internationalisation | P1 | 3 | Locales, devises, juridictions, accessibilité |
| ARCH-2027-015 | Facturation SaaS | P1 | 3 | Simulation abonnements, quotas, usage, rapprochement |

## Projection 2027
T1 : socle sécurité, modularité, données, contrats, fiabilisation Regula, pilotes finance conditionnés aux preuves. T2 : événements, IA, FinOps, observabilité, flags, Angular et recherche Regula. T3 : IaC, internationalisation, facturation simulée, API Regula et Nexus testnet. T4 : qualification indépendante, charge, reprise, pilotes et décision de commercialisation. Dates indicatives, dépendantes des ressources, accès, validation métier et financement. Chaque PBI exige DCT/ADR selon besoin, exigences, tests, preuves, anomalies, rollback et décision Sentinelle. Rapprocher les PBI RT, TECH-MAE, TECH-REG et SEC-PQC existantes sans double comptage.

## Archivage transverse validé PO
ATL-DOC-013 : appliquer la [politique d’archivage Atlas](ATLAS-ARCHIVING-POLICY.md), versions historiques non destructives, baselines, restauration, rétention et qualification Sentinelle. Lot 3 2027, conception des contrats de conservation dès le socle documentaire. Aucun effacement automatique avant validation.

## Arbitrage portefeuille validé PO
La [priorisation 2027](PORTFOLIO-PRIORITIES-2027.md) introduit CITADEL, NOVA, MERCURE et ARGOS comme composants autonomes mutualisés. Elle remplace la répartition indicative antérieure des efforts et avance les MVP au T1, sans bloquer les pilotes commerciaux. Réutiliser les PBI ARCH existantes.

## Livret transverse des environnements
La [préconisation Tech Lead pour les cinq environnements](LIVRET-ENVIRONNEMENTS-DEPLOIEMENT.md) formalise DEV, INT, REC, PREPROD et PROD, leur isolation, la promotion des artefacts et les gates Sentinelle. Cible à mettre en œuvre progressivement ; aucune dépense ni mise en production autorisée par le livret.

## Proposition — classification multiprojet des exigences (02/01/2027)
INGENELION est la source canonique proposée pour les catégories EXM/EXF/EXNF/EXT/EXR. Citadel fournit scope et droits, les documents et la recette projettent la baseline versionnée. Préserver les IDs et historiques, RG/CA/DEC/ACT distincts, pas de duplication ni de qualification héritée.
Voir [roadmap et dossier de conception candidats](EDB-CLASSIFICATION-ROADMAP.md). Aucun changement de code, fusion, qualification ou déploiement.
