# REGULA 0.3 — Différentiel structuré du fonds LEGI
Date : 31/12/2026. Prototype d'analyse documentaire, sans interprétation ou activation réglementaire.

## Source officielle alternative
La DILA diffuse le fonds LEGI (codes, lois et règlements consolidés) sur https://echanges.dila.gouv.fr/OPENDATA/LEGI/ ; fiche du jeu de données : https://www.data.gouv.fr/datasets/legi-codes-lois-et-reglements-consolides. Ces archives XML ouvertes sont distinctes de la consultation web de Légifrance et de l'API PISTE. Elles sont réutilisables selon les conditions de diffusion applicables : indiquer DILA, URL de téléchargement, nom et date de l'archive, et traçabilité du contenu. PISTE et la récupération du JORF restent des chantiers distincts.
Le fonds LEGI est une consolidation documentaire, pas la preuve isolée de la publication d'un acte au JORF. Les deltas ne constituent pas une base exhaustive ; une version peut être absente. La date de début présentée est la valeur du champ LEGI DATE_DEBUT, jamais une date d'application juridique certifiée.

## Prérequis et exécution
- Python 3.10+ (bibliothèque standard, parseur XML et lecteur tar), Node.js 20+ pour le noyau et la veille.
- `npm run test:all` : 49 tests JS et 28 tests Python.
- Téléchargement contrôlé d'un delta répertorié dans le répertoire officiel (exemple effectivement testé) :

```bash
python3 legi.py --download LEGI_20261108-210452.tar.gz \
   --directory .regula/legi --from 2026-01-01 --to 2028-12-31 \
   --output .regula/revue-001.json
```

- Import local d'une archive déjà téléchargée :
```bash
python3 legi.py --local .regula/legi/LEGI_20261120-222218.tar.gz \
   --from 2026-01-01 --to 2028-12-31 --output .regula/revue-002.json
```
- Les archives et rapports sont conservés dans le répertoire privé ignoré par Git ; un rapport local est marqué LOCAL_FILE_UNVERIFIED pour ne pas prétendre prouver son origine réseau. Le téléchargement direct est marqué OFFICIAL_HTTPS_DOWNLOAD avec URL et heure de collecte.
- Limiter l'analyse à dix deltas par appel, 32 Mio compressés, 256 Mio décompressés, 100 000 membres, 2 Mio par article. Les archives globales ne sont pas acceptées. Aucun suivi de redirection, aucune extraction dans l'arborescence, aucun lien symbolique et aucune DTD/entité XML ne sont autorisés. Fichiers et rapports existants ne sont pas écrasés. Codes de sortie : 0 traitement effectué ; 2 erreurs de parsing sélectionné ou version conflictuelle ; 1 erreur d'exécution/intégrité. Un code 0 ne signifie jamais exhaustivité juridique ou absence de changement. Absence d'article du périmètre : `emptyScope:true`.

## Processus métier
1. Sélection initiale de deux CIDs : Code de la consommation (LEGITEXT000006069565) et Code monétaire et financier (LEGITEXT000006072026). Le routage vers les produits concernés est indicatif, par code, et sera affiné.
2. Lecture de META, CONTEXTE, VERSIONS, BLOC_TEXTUEL et des références LIENS. Contrôle de concordance ID de fichier, CID, dates, état et lien propre.
3. Recherche d'une version antérieure via LIEN_ART : date de fin du prédécesseur égale à la date de début du successeur, et références croisées concordantes. Les numéros d'article seuls ne sont jamais utilisés pour apparier.
4. Texte normalisé en conservant les séparations de blocs (empreinte SHA-256 du texte normalisé et du XML brut). Diff unifié des blocs, plafonné à 300 lignes / 4000 caractères par ligne et signal de troncature. Pas de comparaison juridique de tableaux, renvois, modifications typographiques significatives ou dispositions transitoires.
5. Qualification documentaire : candidat stable, traces d'archive et de versions, date de début fournie, date de publication inconnue, liste d'applications potentiellement concernées. L'état reste REVIEW_REQUIRED ; aucun changement n'active une règle.
6. Préparation d'un brouillon d'exigence et de cinq scénarios à spécifier (veille de la date, date, lendemain, périmètre/exceptions, non-régression). Les résultats attendus ne sont jamais présupposés. Le référent compétent doit rattacher l'acte JORF, vérifier le champ, les dates et exceptions, valider la règle via le circuit Regula – BA Assistant – Éclaireur – Sentinelle.

## Classification des résultats
| Code | Signification documentaire |
|---|---|
| TEXT_CHANGED | deux versions contiguës, filiation concordante, texte normalisé différent |
| TEXT_IDENTICAL_METADATA_CHANGE | versions contiguës, texte identique ; métadonnées à étudier |
| PREDECESSOR_UNAVAILABLE | version liée manquante ou conflictuelle ; aucune comparaison |
| NO_PREDECESSOR_LINK | aucun prédécesseur contigu démontré, pas de déduction de création |
| AMBIGUOUS_LINEAGE | plusieurs prédécesseurs possibles |
| LINEAGE_MISMATCH | incohérence entre les références croisées, les dates ou le périmètre |
| VERSION_CONFLICT | même ID avec texte, période, état ou filiation différente ; quarantaine, aucune préférence silencieuse |

Une instruction de suppression issue du delta est signalée à part : elle n'est pas assimilée à une abrogation juridique. L'identification exhaustive des fins de validité, abrogations, renumérotations et transitions reste à développer. Une version en conflit bloque sa comparaison ; les autres candidats restent à revoir. Les archives importées localement ne font pas elles-mêmes preuve de l'origine officielle ; le hash ne prouve que l'intégrité des octets observés. Pas de registre durable de versions complet, de stockage partagé, d'acquisition automatique des deltas ni de dossier de conformité certifié.

## Architecture
Python standard pour la lecture sûre des archives et XML ; JSON structuré pour le futur adaptateur Maestro, sans dépendance d'exécution externe ou contrat API encore branché. Le noyau Node existant reste inchangé. Le rapport est un artefact local, pas une écriture dans BA Assistant ; aucune ordonnance automatique ou révision de règle de production.

## Correctif de robustesse introduit avec V0.4
L'état source exactement observé `MODIFIE_MORT_NE` est conservé mais rendu non sélectionnable, y compris pour une période inversée. Les liens qui le référencent restent documentaires ; ils ne sont pas utilisés comme prédécesseurs. Les autres incohérences de période restent rejetées. Le différentiel restitue séparément les versions non sélectionnables, sans interprétation juridique.
