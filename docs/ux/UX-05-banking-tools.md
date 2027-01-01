# UX-05 — Boîte à outils bancaires mobile
Parent #46. Proposition Tech Lead.
## Navigation
Outils > Crédit / Affacturage, accès sans projet. Formulaires dédiés, champs numériques avec unités et clavier décimal, validation inline, résultats en cartes, détail des hypothèses repliable, export accessible. Pas de calcul automatique sur saisie invalide. Projet facultatif pour rattachement futur, pas de sauvegarde implicite.
## Crédit
Préserver capital, taux nominal annuel, durée mois, frais initiaux, assurance mensuelle, mensualité hors assurance, TAEG indicatif, coût total et CSV amortissement. Distinguer mensualité avec assurance. TAEG non certifié, hypothèses mensualités régulières et frais initiaux. Tableau mobile avec détail par échéance, défilement borné, export CSV inchangé. Pas de modification moteur sans tests de référence.
## Affacturage
Préserver facture TTC, quotité, commission, taux annuel, durée jours, financement brut, part non financée, commission, intérêts base 360, net indicatif. Afficher hypothèses et distinguer réserve/part non financée des frais. Pas de prétention à couverture contractuelle complète. Futures options : grilles, fonds garantie, PNS, reverse factoring, hors lot.
## Critères
UX05-01 accès autonome; 02 parité calcul crédit; 03 parité affacturage; 04 rejet champs vides/non finis/hors bornes; 05 unités et décimales françaises; 06 clavier mobile; 07 résultats et hypothèses lisibles; 08 CSV parité; 09 aucun débordement page 360/390/412; 10 aucun résultat périmé présenté comme actuel; 11 aucun changement données projet; 12 accessibilité focus/contraste. Tous NOT_RUN, NO_GO. Aucun déploiement.