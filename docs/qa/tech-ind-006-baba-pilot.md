# TECH-IND-006 — Pilote BABA, incrément 2
Date : 01/01/2027. P0, en cours. Ticket https://github.com/nicolasschirmer-lab/BaBanking/issues/24.
Préflight : Architecte [200be33e70eddbf2c5f0949ab7d75336f560800c](https://github.com/nicolasschirmer-lab/architecte/commit/200be33e70eddbf2c5f0949ab7d75336f560800c) (script blob 0bcf21f0e52c5049540f510d02adf46b023444ef) utilisé sans duplication. Témoin : R85 `a968fd53d4d42d192e33ab899f607ca499271959` ; R84 reste intacte.

## Baseline réelle
Arbre Git récupéré intégralement (173 blobs, SHA et tailles vérifiés individuellement). Arbre reconstitué localement : `f6f20f876e4ac313973cb606833b6faa425c1568`, exact arbre source. Le commit local de reconstitution est différent du SHA GitHub ; le lien de preuve porte sur l'arbre. Préflight : aucun constat de signature, 2 images binaires non analysées (icon-192.png, icon-512.png), 171 blobs réguliers texte lus, un manifeste npm sans dépendances et sans lockfile. Statut REVIEW_REQUIRED ; pas de certification de secrets ou de sécurité. Audit manuel du workflow révèle l'installation non verrouillée de Playwright 1.58.2. Tests baseline : JS 174/174 et Python/SQLite 61/61.

## Correction proposée
- Déclaration exacte de @playwright/test 1.58.2 en devDependencies, sans montée de version. Lockfile npm v3 : 4 composants y compris fsevents optionnel macOS. Initialisation hors ligne à partir des métadonnées publiques des mêmes versions, concordance des empreintes et dépendances observées dans les sources suivantes : [registre npm Playwright](https://registry.npmjs.org/playwright/1.58.2), [SEMOSS lockfile](https://github.com/SEMOSS/training/blob/main/package-lock.json), [grcengineering lockfile](https://github.com/grcengineering/grcengineering.github.io/blob/main/package-lock.json). Les tarballs n'ont pas été téléchargés ou vérifiés physiquement.
- npm 11.21.3 a normalisé le lock, rejeu `npm install --package-lock-only --offline --ignore-scripts --no-audit --no-fund` byte-identique ; `npm ci --dry-run --offline --ignore-scripts --no-audit --no-fund` PASS (3 composants sur Linux).
- Installation réelle `npm ci --offline --ignore-scripts --no-audit --no-fund` en échec ENOTCACHED : tarballs absents (pas d'accès réseau npm dans cet environnement). Navigateur et audit CVE non exécutés. Ne pas assimiler le dry-run à une installation.
- Workflow navigateur : checkout sans conservation du credential, npm ci sans scripts, contrôle de non-mutation des manifestes, génération SBOM et SHA, audit npm seuil high (échec bloquant), exécution Playwright depuis le binaire local, preuves de dépendances jointes à l'artefact existant. Pas de nouveau workflow ni de déploiement. Références d'actions par tag majeurs, épinglage intégral encore à traiter.

## SBOM réel sur lock
`npm sbom --package-lock-only --sbom-format cyclonedx` exécuté localement, CycloneDX 1.5 : [inventaire](tech-ind-006-baba-npm.cdx.json). Les quatre versions et quatre SHA-512 correspondent au lockfile. Il s'agit d'un inventaire **pré-build** npm ; ni un SBOM d'artefact déployé, ni un audit de vulnérabilités, ni une validation intégrale de schéma externe. fsevents est optionnel sur macOS.
- SHA256 lockfile : fd3daec20971008aafa2ad48759929b7aad056f718245041e2cf9be61267e889
- SHA256 SBOM : 231968a441f0b144bb4f3e419446fd5d3fb12d9422982825cee75a3f8811ce84

## Tests et état de qualification
Node 24.24.0, Python 3.12.16, npm 11.21.3 : 174/174 JS et 61/61 Python/SQLite sur le candidat local, aucun échec ; aucun changement métier.
Préflight exécuté sur l'arbre candidat : 176 blobs réguliers, aucun constat de signature, inventaire 4 composants, deux binaires hors scan maintiennent REVIEW_REQUIRED. YAML du workflow parsé localement et étape npm ci contrôlée. Ce contrôle est seulement heuristique et ne répare pas les lacunes historiques.
CI distante à exécuter sur le SHA final avec registre accessible et budget/quotas vérifiés, puis vérification SBOM/audit et campagne navigateur indépendante Sentinelle. Les contrôles SAST, secrets complets/historique, audit des autres écosystèmes et provenance artefact restent ouverts.
Verdict : GO local pour le périmètre tests et lockfile/SBOM, NO-GO exploitation et clôture TECH-IND-006. Ni R84, ni main, ni registre central de données modifiés. Commit candidat avec skip ci pour éviter déclenchements automatiques non contrôlés ; pas de nouveau job distant engagé.
