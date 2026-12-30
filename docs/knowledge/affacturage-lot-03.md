# Affacturage — Lot 3
Statut : spécifications génériques, non exécutées. Paramètres illustratifs, pas de comportement IMX attesté.

## AFF-008 — Tarification TPE et forfaitaire
RG-AFF-019 : sélectionner la grille applicable selon contrat, segment, date d'effet et événement facturable. TPE désigne ici le segment très petites entreprises, à confirmer selon nomenclature interne.
RG-AFF-020 : distinguer forfait, commission proportionnelle, minimum, maximum, périodicité et fiscalité applicable ; appliquer l'ordre contractuel.
RG-AFF-021 : versionner les grilles, interdire les chevauchements ambigus et les doubles facturations.
TC-AFF-021 : forfait mensuel illustratif 100 EUR => 100 EUR hors taxes avant autres frais.
TC-AFF-022 : rejeu de facturation => pas de doublon.
TC-AFF-023 : deux grilles applicables sans priorité => anomalie bloquante.
TC-AFF-024 : changement de grille à date d'effet => appliquer règle de rattachement contractuelle.

## AFF-009 — Commission de financement
RG-AFF-022 : calculer sur encours financé, taux, durée et convention de jours contractuels.
RG-AFF-023 : gérer variations de taux et d'encours par périodes sans chevauchement.
RG-AFF-024 : tracer arrondis, régularisations et annulations.
TC-AFF-025 : 100000 EUR, 4.5 % annuel, 30 jours ACT/360 => 375 EUR.
TC-AFF-026 : encours nul => commission proportionnelle nulle hors forfait distinct.
TC-AFF-027 : 15 jours à 4 % puis 15 jours à 5 %, encours 100000 ACT/360 => 375 EUR avant arrondi intermédiaire.
TC-AFF-028 : convention de jours absente => calcul non qualifiable.

## AFF-010 — Commission d'affacturage
RG-AFF-025 : définir assiette (cession, chiffre d'affaires ou autre), taux et événement facturable.
RG-AFF-026 : appliquer minima, maxima et traitement des avoirs selon contrat.
RG-AFF-027 : prévenir double facturation et tracer corrections.
TC-AFF-029 : assiette 100000 EUR, taux 0.5 % => 500 EUR.
TC-AFF-030 : commission calculée 20 EUR, minimum contractuel 50 EUR => 50 EUR.
TC-AFF-031 : avoir de 1000 EUR, taux 0.5 %, régularisation proportionnelle autorisée => crédit de 5 EUR hors taxes.

## AFF-011 — DSO
RG-AFF-028 : définir méthode, période, périmètre et cohérence HT/TTC.
RG-AFF-029 : méthode illustrative DSO = encours moyen / chiffre d'affaires de période * nombre de jours ; ne pas confondre avec méthode countback.
RG-AFF-030 : chiffre d'affaires nul ou données incompatibles => indicateur non calculable, motif explicite.
TC-AFF-032 : encours moyen 150000, CA annuel 1200000, 365 jours => 45.625 jours.
TC-AFF-033 : CA nul => non calculable.
TC-AFF-034 : encours nul et CA positif => 0 jour.
TC-AFF-035 : encours TTC et CA HT non harmonisés => anomalie de périmètre.

## AFF-012 — Reverse factoring
RG-AFF-031 : identifier donneur d'ordre, fournisseur, factor et facture approuvée ; contrôler autorisations et éligibilité.
RG-AFF-032 : distinguer paiement anticipé fournisseur et règlement du donneur d'ordre à échéance ; frais et recours selon contrat.
RG-AFF-033 : contrôler doublons, litiges, annulations, échéances et plafonds.
TC-AFF-036 : facture approuvée et éligible => proposition de paiement anticipé selon contrat.
TC-AFF-037 : facture non approuvée => blocage du financement.
TC-AFF-038 : facture déjà financée => pas de double financement.
TC-AFF-039 : annulation après financement => traitement de régularisation autorisé et tracé, pas de suppression silencieuse.

## PNS
Définition et règles en attente de confirmation métier. Aucun test spécifique comptabilisé.

## Sources et validation
Contrats, grilles tarifaires, procédures comptables et documentation progiciel à collecter. Aucun taux ou seuil présenté comme standard réglementaire. Contrôler références, données manquantes, idempotence, écritures et qualification après changement de résultat.
