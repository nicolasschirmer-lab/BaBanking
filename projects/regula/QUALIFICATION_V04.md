# REGULA — Rapport de qualification technique V0.4
Date : 31/12/2026. Node 24.24.0, Python 3.12.16, SQLite standard.
**Verdict local : GO prototype documentaire et persistance, NO-GO production réglementaire.** Aucun verdict indépendant de Sentinelle.

## 1. Tests locaux
110/110 réussis : 49 JS (noyau et veille), 31 import/diff LEGI (28 précédents + 3 nouveaux), 30 corpus SQLite. Vérifications : relecture, imports idempotents, recherche à deux dates, conflits, chevauchements, rollback de transaction, bases inconnues, intégrité, sauvegarde/relecture, rejet de versions non sélectionnables.

## 2. Essai sur données réelles : trois archives DILA
Source DILA https://echanges.dila.gouv.fr/OPENDATA/LEGI/ ; le fonds intégral n'a pas été chargé. Les deux premières archives ont été téléchargées lors de V0.3 et réimportées localement (provenance locale étiquetée sans attestation de réseau). La troisième a été téléchargée et importée via le connecteur V0.4 ; après correction du parseur, les mêmes octets et le reçu de collecte ont été contrôlés et réimportés dans la base finale.

| Archive | SHA-256 | Versions indexées |
|---|---|---:|
| LEGI_20261108-210452.tar.gz | 43b7f7726c232e5ad6088f297ce8cf915633ad87281f29af4b8d975bd2a837e5 | 0 |
| LEGI_20261120-222218.tar.gz | a83f756d2c6b6850afe6bf58e645fb53c1a920651d8f2a31d1befaa4c3748d32 | 83 |
| LEGI_20261230-225947.tar.gz | 235a0a9f78b48b217b5e568a4f0af806f28a05242ec6a55e2fe21c2d492ac44c | 83 |

Total : 37 396 679 octets d'archives compressées ; 166 IDs de versions distincts, 3 Code de la consommation et 163 Code monétaire et financier ; 0 conflit d'archives/version, 0 erreur finale de parsing, 1 version non sélectionnable. La fenêtre de démonstration choisie 2026–2028 produit dix différences textuelles appariées, à vérifier, et non dix réformes nouvelles du jour. Une instruction documentaire n'est pas assimilée à une abrogation.

### Anomalie détectée et correction
Première lecture du 30/12 : six articles rejetés par le contrôle de périodes ; le détail a montré un état source MODIFIE_MORT_NE daté de manière inversée et cinq versions qui contenaient un lien vers cet état. La correction conserve la version et les liens comme preuve documentaire mais les exclut de la sélection temporelle et du rapprochement comme prédécesseur. Les autres périodes incohérentes demeurent bloquées. Après rejeu : six articles récupérés, dont un explicitement non sélectionnable, zéro erreur finale. Aucun arbitrage juridique sur l'état n'est inféré.

## 3. Recette opérationnelle
| Contrôle | Résultat observé |
|---|---|
| Réimport du dernier delta | DUPLICATE, même date de première observation |
| L612-1, date documentaire 09/04/2026 | DOCUMENTARY_MATCH, LEGIARTI000051557862 |
| L612-1, date documentaire 31/12/2026 | DOCUMENTARY_MATCH, LEGIARTI000053783100 |
| L612-1, date documentaire 09/01/2028 | DOCUMENTARY_MATCH, LEGIARTI000053413581 |
| Même requête avec connaissance antérieure à l'import | INDETERMINATE / NO_OBSERVED_VERSION |
| Vérification profonde de la base finale | INTEGRITY_OK, trois archives / 166 observations |
| Sauvegarde SQLite et réouverture | OK, format .sqlite3 |

Ces références et dates proviennent exclusivement des métadonnées consultées, pas d'une qualification d'applicabilité juridique. Les archives brutes et données d'exécution sont conservées dans la base privée, non publiée sur GitHub.

## 4. Limites et prochain jalon
Fonds de référence incomplet, aucune garantie de couverture des textes actuels, actes JORF et dispositions transitoires non vérifiés, pas de révision automatisée de règles, pas de validation humaine, pas de service de base partagé ou accès authentifié. Le registre de règles exécutable reste isolé. Prochaine priorité : manifeste des deltas et couverture (historique, lacunes, fraîcheur) puis rapprochement JORF et circuit de qualification connecté à BA Assistant/Maestro.
