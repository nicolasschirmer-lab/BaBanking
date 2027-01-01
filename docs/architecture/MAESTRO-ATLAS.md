# MAE-019 — Contrat de consolidation Atlas / Maestro

Date : 31/12/2026. ADR-002 : Atlas est le poste de pilotage global ; Maestro assure l'orchestration et l'administration. Contrat local côté Maestro, non exposé. Recherche dans les dépôts accessibles : aucun dépôt Atlas distinct identifié. Contrat Atlas consommateur et hébergement effectifs à confirmer.

## API proposée
createAtlasApi({loadGrants,loadTechnical,loadBudget,loadLicenses,clock,maxAgeMs}) : adaptateur asynchrone v1, GET /v1/atlas/overview, aucun endpoint de mutation. Principal central authentifié et MFA vérifiée par le futur serveur ; principal fourni ici comme objet de confiance. loadGrants résout deux fois les autorisations du sujet, au début et juste avant la réponse ; aucun grant client accepté. Perte d'une autorisation utilisée → 403 et aucune donnée. Expiration exclusive. Limites 2048 grants bruts et 256 périmètres projets visibles. Aucune découverte de tenants non autorisés.

## Cloisonnement et projections
- atlas:technical, un tenant et un projet explicitement autorisés : charge uniquement ce périmètre et vérifie les scopes imbriqués (MAE-007 dashboard et MAE-017 télémétrie). Comptages de runs, état déclaré des agents et état observé séparés, comptages télémétriques et alertes à codes fixes. Pas de noms libres, logs, documents métier, références de preuve ou identifiants de runs.
- atlas:costs, tenant explicite, projectId=null : permission distincte, budget MAE-009 en centimes et par période, ni agrégation financière intertenant ni globalisation de périodes.
- atlas:licenses, tenant explicite, projectId=null : permission distincte, produit, état, date d'expiration et nombre de fonctionnalités épuisées MAE-018. Pas de droits détaillés, IDs de licence ou informations de clients/utilisateurs.
- Le portefeuille technique détermine les tenants visibles ; pas de projection commerciale pour un tenant sans projet autorisé.

Loaders : loadTechnical(scope) → {tenantId,projectId,collectedAt,dashboard,telemetry}; loadBudget({tenantId}) → {tenantId,collectedAt,budget}; loadLicenses({tenantId}) → {tenantId,collectedAt,licenses}. Dates de collecte injectées par un adaptateur de confiance, en ms UTC. maxAgeMs provisoire 5 min ; snapshot périmé/futur/absent ne doit pas produire un faux zéro ou du vert. Les sorties stale/unavailable sont distinguées de not_authorized. Les états des agents sont ceux observés à l'instant de télémétrie, pas une preuve de disponibilité actuelle. Réévaluation de la fraîcheur à la réponse. Défaillance d'une source : statut générique sans détails internes, aucune donnée rejetée divulguée. Synthèse de portefeuille : nombre de projets visibles, disponibles et nécessitant attention ; pas de score global artificiel.

## Qualification locale
150/150 tests Maestro : 125 existants, 24 unitaires MAE-019, 1 intégration locale avec les modules réels MAE-001, 007, 009, 017 et 018 (données de démonstration). Recette : visibilité multi-tenant, autorisations séparées, MFA déclarative, refus de mutation, révocation/expiration durant collecte, rejet de scopes incohérents, fraîcheur et données manquantes, préservation de l'état déclaré versus observé, budget et quotas séparés. Tous les exemples sont fictifs. Suite BA globale et CI non vérifiées ici ; aucune qualification indépendante Sentinelle.

## Limites / suites
Le serveur doit authentifier principal/MFA, fournir autorisations de confiance, appliquer les contrôles d'accès aux loaders eux-mêmes, vérifier fraîcheur et horloge, journaliser les accès et garantir révocations/arrêt d'urgence. La relecture finale protège la réponse, mais ne remplace pas l'autorisation de chaque lecture dans les systèmes sources. Pas de transport HTTP, stockage partagé, console Atlas graphique, appel externe, intégration BA ou agent réel. Aucun déploiement. GO adaptation locale en lecture seule ; NO-GO exploitation.

Prochain : MAE-020 délégation granulaire et révocation, puis intégration progressive et qualification indépendante.
