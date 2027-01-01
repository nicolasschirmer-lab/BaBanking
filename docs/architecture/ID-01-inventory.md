# ID-01 — Inventaire initial vérifié
Périmètre : BaBanking feature/baba-ux-angular, quatre fichiers consultés.
| Fichier | Blob | Constat | Traitement |
|---|---|---|---|
| frontend/src/index.html | 61c9b1b0c3ca19d8c9173c9f704ad1b7db7faf92 | title BA Banking Assistant, baba-root | titre configurable, sélecteur stable |
| frontend/package.json | bd048a8fa75f544878978ecc7382d58473d58b55 | baba-frontend | conserver |
| frontend/src/projects/project-store.ts | 3af65a675050dfe49010b96efa0596690154bc5d | ba-v2 | conserver, aucune migration destructive |
| frontend/src/main.ts | aaed509bd97b59a9ea2fe373c9f2dd7b0ac433eb | en-tête BA Banking Assistant, baba-root | branding configurable, sélecteur stable |

Inventaire partiel : autres fichiers, branches, manifests, stockage diagrammes, CI/CD, OIDC, domaines, API et autres dépôts non audités dans cette campagne. Ne pas remplacer globalement les noms. Prochain lot : inventaire exhaustif par dépôt et classification présentation/identité/contrat/persistance/infrastructure. Tests NOT_RUN. NO_GO pour renommage réel.

## Extension transverse — branches par défaut
README vérifiés : atlas a23e39cdbd20f7a978b31bf3eca58d6aac11a939 ; citadel 63333452e160a6d999065e13e7ebfa53f79ebe47 ; argos 0ffe3006e7f9079b0abaf1de4b7d947c7e063a94 ; mercure a78b8eb918256ebe699dce80a5ea923d5eadbbc4 ; maestro e6dd3330338aadbb9b42a4bb4f297cd2a5857545. Références documentaires aux noms BA Banking Assistant, Sentinelle, Citadel et Maestro. Les cinq lectures package.json racine retournent 404 ; aucune conclusion sur les branches de développement. Inventaire de code transverse restant à faire. ID-01 PARTIAL, NO_GO.

## Branches de développement — inventaire partiel
Atlas feature/atlas-sprint-0 package.json f681e6eb3b22b5bf8431ccf98f40d8aafc667c5b : atlas-portfolio, Angular déclaré 22.3.2, Node >=24.15 <25 ; scripts maestro:probe et portfolio:probe à auditer. Citadel feature/backend-liveness package.json 5d2c6f8e31d49001c8b9c720b28c7b76cc810704 : citadel, jose, Node 24. Mercure feature/s0-foundation package.json c358e03ee89e304d4f7d06cdf49425680301cfc6 : mercure-finops, Node >=24. Conserver ces noms techniques. Citadel feature/s0-foundation et Argos feature/arg-002-architecture : package.json racine 404. Recherche de branches paginée non exhaustive ; Maestro aucune branche trouvée avec filtre feature/ dans ce dépôt, vérifier registre historique. Versions déclarées non validées par installation. Audit des contrats et sources restant à faire. ID-01 PARTIAL.
