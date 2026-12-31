# Gouvernance documentaire transverse
Validation produit : mise à jour DTC (DCT dans les documents existants), SFG, SFD, STG, STD.
Pour chaque PBI et refactoring : analyser les impacts, actualiser les documents concernés, tracer version, commit, exigences, tests, auteur et statut. Documenter les absences d'impact. Architecte maintient DTC/STG/STD; analyse métier maintient SFG/SFD; Éclaireur vérifie la traçabilité; Sentinelle contrôle la cohérence avant qualification. Appliquer à chaque sprint et à chaque projet, sans dupliquer inutilement les sources.
## Maestro : impacts à traiter
DTC/STG : architecture cible Angular/TypeScript, design system, séparation API/moteur, sécurité multiclient, télémétrie.
SFG : supervision, anomalies, pilotage et IQC avant/après sprint.
SFD : cycle de vie, habilitations, erreurs, récidives, indicateurs et règles de qualification.
STD : contrats DTO, sept routes, validateurs, stockage SQLite, tests et intégration navigateur.
État : contrats et validateurs développés; trois routes raccordées au navigateur selon dernier incrément connu; qualification non confirmée. Migration Angular non réalisée. Agents externes opérationnels non qualifiés.
Ce registre d'impacts ne remplace pas les cinq dossiers détaillés; leur inventaire et leur actualisation restent nécessaires.
