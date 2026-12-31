# REGULA — Rapport de qualification technique V0.3

Date : 31/12/2026. Qualification locale du prototype ; aucun verdict indépendant Sentinelle.

## Tests automatisés
- 49/49 tests JavaScript de non-régression V0.1–0.2.
- 28/28 tests Python du connecteur et du différentiel LEGI (archives synthétiques, gestion des erreurs, filiation, différentiel, dates, conflits, sécurité, intégrité, sortie sans activation).
- Total : 77/77 réussis.

## Recette sur données réelles
Canal : DILA (https://echanges.dila.gouv.fr/OPENDATA/LEGI/). Réutilisation des données LEGI avec attribution. Les fichiers sources bruts sont conservés uniquement en espace de travail privé et ne sont pas versionnés.
1. Le téléchargeur intégré a reçu le delta LEGI_20261108-210452.tar.gz (HTTP 200, 554146 octets). Aucun article du périmètre des deux codes n'a été livré dans ce delta : zéro version, zéro erreur. Ceci ne prouve pas l'absence de changement réglementaire.
2. Delta LEGI_20261120-222218.tar.gz reçu directement depuis la source (HTTP 200, 14663849 octets), puis importé localement : https://echanges.dila.gouv.fr/OPENDATA/LEGI/LEGI_20261120-222218.tar.gz ; SHA-256 a83f756d2c6b6850afe6bf58e645fb53c1a920651d8f2a31d1befaa4c3748d32. 15192 membres, 109864068 octets déclarés décompressés ; 83 versions sélectionnées (80 CMF et 3 Code de la consommation), 0 erreur d'article, 0 conflit, 5 rapprochements textuels. Fenêtre de démonstration choisie : 01/01/2026–31/12/2028. Les lignes ci-dessous sont des valeurs de métadonnées d'archives ; ce ne sont ni des changements du jour ni des avis juridiques.

| Article (Code monétaire et financier) | ID précédent | ID candidat | DATE_DEBUT issue de LEGI |
|---|---|---|---|
| L511-23 | LEGIARTI000042735467 | LEGIARTI000052093285 | 2026-01-01 |
| L511-22 | LEGIARTI000029722045 | LEGIARTI000052093290 | 2026-01-01 |
| L612-20 | LEGIARTI000050370559 | LEGIARTI000053151515 | 2027-01-01 |
| L612-1 | LEGIARTI000051557862 | LEGIARTI000053783100 | 2026-04-10 |
| L612-1 | LEGIARTI000053783100 | LEGIARTI000053413581 | 2028-01-09 |

Cinq candidats de revue ont été produits, avec cinq brouillons d'exigences et vingt-cinq scénarios de tests à préciser, aucun résultat de conformité prérempli. Le rapport est conservé dans le workspace privé. Les références peuvent être remontées aux actes JORF dans une prochaine étape ; aucune disposition ni seuil réglementaire n'est activé, même si les dates sont antérieures à la date courante.

## Verdict
GO prototype d'import et de rapprochement, sur deux deltas réels et sur les tests synthétiques. Le canal ouvert DILA répond : possibilité de poursuivre sans PISTE pour importer ses archives LEGI. NO-GO pour surveillance exhaustive ou mise en production réglementaire : absence de fond de référence complet, d'index de publications JORF, de revue juridique humaine et d'intégrations opérationnelles BA Assistant/Maestro/Sentinelle/Éclaireur. Pas de collecte planifiée ni d'export automatique vers le registre métier.
