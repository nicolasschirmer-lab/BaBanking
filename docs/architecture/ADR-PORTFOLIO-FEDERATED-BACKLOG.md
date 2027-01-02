# ADR — Backlogs fédérés

Statut : proposé, bascule non activée.

Les dépôts projets deviennent sources de référence après qualification et fusion de leurs branches de migration. BA Banking Assistant conserve une vue consolidée et les projets non migrés. Aucun double flux d'écriture.

## Contrat
Chaque dépôt expose backlog/<id>.json, avec schemaVersion, revision, observedOn, sourceBlob, source et project (id, name, coverage, items). Les références sont uniques dans un projet. La révision locale devra évoluer indépendamment de la révision centrale après bascule.

## Synchronisation
Collecter les fichiers à des commits immuables, valider le schéma et l'identité du projet, refuser les doublons, les révisions régressives et les suppressions non autorisées. Conserver les champs métier et preuves sans transformation. En cas d'échec, conserver le dernier instantané valide et signaler la source indisponible. Produire un rapport de différences et une PR, sans fusion automatique. Les projets non migrés restent sous gouvernance historique.

## Transition
Maestro : migration/maestro-v2. Sentinelle, Regula, Atlas, Credit Expert, Copro Optimizer, Architecte, Éclaireur, site professionnel et Citadel : migration/backlog. Ne pas traiter ces branches comme sources de production avant qualification. Le collecteur historique reste inchangé pendant la transition.

## Critères de qualification
Identité intégrale des instantanés, idempotence, ajout/modification, rejet des doublons, suppression et révision régressive, indisponibilité, préservation des projets non migrés et absence de fusion automatique. Sentinelle qualifie avant activation.

## Proposition — classification multiprojet des exigences (02/01/2027)
Réconciliation INGENELION à préparer : inventorier l'ensemble ING/KLE/EDB/SPEC, rattacher les sous-PBI EDB-TYP sans doublon et vérifier la couverture/source avant nouvelle révision centrale. R92 reste intact, sources candidates non activées.
Voir [roadmap et dossier de conception candidats](EDB-CLASSIFICATION-ROADMAP.md). Aucun changement de code, fusion, qualification ou déploiement.
