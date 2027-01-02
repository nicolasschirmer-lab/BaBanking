# ARCH-REF-002 — Mutualisation du moteur financier

31/12/2026, branche de recette feature/portfolio-registry, baseline Git vérifiée `656c06dcf4147637ead58b682d8c1426afe68409`. Intervention manuelle du Tech Lead. Le moteur autonome Architecte n'exécute pas cette campagne.

## Constat
Deux implémentations de la mensualité/TAEG étaient présentes : active dans app.js et historique dans finance.js. Les intérêts d'affacturage étaient aussi calculés dans des modules distincts (facture base 360 jours, encours base 365 jours, commission et réserve de nature différente). Risque de divergence et de maintenance redondante.

## Modifications
- Une seule implémentation pure de mensualité, taux indicatif, échéancier et intérêts simples, réutilisée par les deux écrans. Compatibilité d'import de la boîte à outils conservée.
- Extraction de la présentation financière de app.js vers finance-ui.js. Taille de app.js en octets UTF-8 : 6806 → 4370 (-35,8 %), hors nouveau module; ce n'est pas une réduction équivalente du volume total de code.
- Les conventions 360 et 365 sont explicitement distinctes. Les résultats de commission, réserve, DSO, net négatif éventuel et frais/assurance conservent leurs hypothèses historiques.
- Renforcement : valeurs/résultats non finis refusés, durée totale limitée à 1200 mois, calcul stable à très faible taux, recherche du taux non plafonnée silencieusement et refus hors plage. Dernier solde d'amortissement exactement nul; dates/arrondis comptables non traités. Les valeurs vides sont refusées au lieu d'être assimilées à zéro; export CSV ancien retiré après toute tentative de recalcul invalide. Ces corrections sont volontaires sur cas limites, non une nouvelle règle réglementaire.
- Couplage UI/finance supprimé pour les formules; nouveau module précaché. Pas de migration de données, ni modification du référentiel réglementaire.

## Preuves
Comparaison différentielle sur les deux versions réelles (script `scripts/finance-compatibility.mjs <baseline> <candidat>`), données synthétiques :
- 84 cotations historiques (mensualité et TAEG), 84 échéanciers avec différé, 36 cas encours/DSO.
- 84 cotations de l'écran actif comparées à ses formules historiques, 108 simulations de factures.
- Total **396 comparaisons de scénarios**, toutes conformes à une tolérance relative 1e-8 (plancher absolu 1e-8). Écart absolu maximum constaté tous champs numériques confondus : 0,000001644. Pas une garantie de conformité réglementaire ni d'exactitude centime pour chaque cas limite.
- Exemples historiques écran actif : capital 200 000 €, 3,5 %, 240 mois, 1 000 € frais, 30 € assurance → mensualité 1 159,92 €, taux indicatif 3,92 %, coût 86 580,66 € ; facture 10 000 €, quotité 90 %, commission 1 %, taux 5 %, 60 jours, base 360 → intérêt 75 €, net 8 825 €.
- 97/97 tests Node locaux (80 précédents + 17 nouveaux) et 36/36 Python, aucun échec résiduel. Tests d'intégration de l'écran actif avec DOM simulé, export et précache, sans navigateur réel.
- GO recette technique locale / NO-GO exploitation réglementaire ou publication. Qualification indépendante Sentinelle, CI distante, E2E navigateur et branchements aux projets futurs à réaliser. Aucune fusion, aucune publication, aucune validation juridique revendiquée.
