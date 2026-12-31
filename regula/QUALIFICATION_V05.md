# REGULA — Rapport de qualification technique V0.5
Date : 31/12/2026.
**Verdict local : GO prototype de synchronisation bornée ; NO-GO production réglementaire.** Aucun verdict indépendant de Sentinelle.

## Tests locaux
140/140 : 49 JS, 31 LEGI, 30 corpus, 30 sync. Migration explicite V1→V2 sur une copie de la sauvegarde V0.4, journal de découverte/exécution, restrictions réseau, reprise, fraîcheur, rejeu, intégrité.

## Recette réelle DILA
Source : https://echanges.dila.gouv.fr/OPENDATA/LEGI/ ; catalogue observé le 31/12/2026, 56 deltas visibles. Le plus récent : LEGI_20261230-225947.tar.gz. Décalage de libellé : 1 jour, dans la politique technique locale (3 jours). Le fonds global figure au catalogue mais n'a pas été chargé.

Fenêtre de recette : 28–30/12/2026, limite de deux tentatives.
| Archive | SHA-256 | Observations valides | Rejets |
|---|---|---:|---:|
| LEGI_20261228-223934.tar.gz | 5ff08fe42ac3b80da3d4d4ac083c40809cb8074387e33f75a150e3a308cd9048 | 943 | 41 |
| Delta du 29/12 | 8fcefd5c1d9a18b7088cba99b49e2f359fb8dc22d65c1fbe102eaa64b1d5ba31 | 71 | 0 |

Delta du 30 déjà importé. Résultat PARTIAL, couverture REVIEW_REQUIRED. Rejeu réel : aucun nouveau téléchargement, mêmes statuts (2 importés, 1 partiel). Catalogue élargi 08/11–30/12 : 51 à récupérer, 4 importés, 1 partiel, 0 conflit de nom. Pas de garantie d'exhaustivité, même pour les jours non listés.

## Corpus cumulé
5 archives, 59 439 305 octets compressés, 1 125 IDs de versions distincts (71 consommation, 1 054 monétaire et financier), 1 180 observations dont 21 non sélectionnables, 0 conflit de version ou de nom d'archive, 41 erreurs d'analyse. Vérification profonde : INTEGRITY_OK (3 tentatives catalogue, 2 exécutions, 5 archives et 1 180 observations).

## Anomalie bloquante
39 rejets « Période du lien invalide » et 2 « Période ou métadonnées incohérentes ». Des périodes de la source associées à des états MODIFIE sont inversées (ex. 03/01/2018–01/01/2018 et 03/03/2009–01/05/2008). Les autres états et liens doivent être qualifiés sans correction automatique des dates ni inférence juridique. Les octets bruts restent disponibles dans le corpus. REG-042 : revue, réanalyse versionnée, conservation des dates d'observation et séparation des versions non sélectionnables ; rapprochement JORF nécessaire.

## Limites
Pas de fonds de référence exhaustif, de règle de conformité activée, d'intégration effective BA/Maestro, de planification active ou de mise en production. Contrat d'événement JSON préparé. La vérification locale ne prouve pas l'authenticité face à un administrateur. Les données brutes et le corpus restent privés.
