# AFF-004 — Frottement de règlement
Statut : référentiel générique, à valider selon contrat et paramétrage ; tests spécifiés, non exécutés.

## Définition
Écart constaté lors du rapprochement entre le montant restant dû d'une créance et le montant du règlement imputé. Distinguer sous-paiement, trop-perçu, paiement partiel, avoir, litige, frais et écart de change. Un écart n'est pas automatiquement une perte ni une autorisation de solder.

## Règles
- RG-FROT-001 : écart signé = restant dû avant imputation - règlement imputé, dans une même devise et après prise en compte des avoirs déjà comptabilisés.
- RG-FROT-002 : seuil absolu et/ou relatif, mode de combinaison, inclusivité, devise, arrondis et périmètre définis par politique versionnée ; seuil absent => aucune régularisation automatique.
- RG-FROT-003 : distinguer paiement partiel attendu et règlement présenté comme définitif ; ne pas solder un paiement partiel par tolérance sans autorisation.
- RG-FROT-004 : traiter séparément trop-perçu et sous-paiement ; ne pas compenser entre factures sans règle explicite.
- RG-FROT-005 : tracer imputation, écart, motif, décision, écritures et éventuelle annulation ; rejeu idempotent.
- RG-FROT-006 : contrôler les litiges, devises, références orphelines et autorisations avant régularisation ; recalculer soldes et impacts financement selon contrat.

## Jeu de recette
Hypothèse illustrative uniquement : EUR, seuil absolu inclusif de 5 EUR, règlement définitif, sous-paiement autorisé à la régularisation sous réserve des autres contrôles. Aucun seuil standard IMX présumé.

| ID | Restant dû | Imputé | Attendu |
|---|---:|---:|---|
| TC-FROT-001 | 1000 | 1000 | Écart nul, rapprochement exact |
| TC-FROT-002 | 1000 | 998 | Écart +2, candidat à régularisation |
| TC-FROT-003 | 1000 | 995 | Écart +5, seuil inclus |
| TC-FROT-004 | 1000 | 994.99 | Écart +5.01, résiduel à traiter |
| TC-FROT-005 | 1000 | 1002 | Écart -2, trop-perçu distinct |
| TC-FROT-006 | 1000 | 998 | Paiement partiel déclaré, solde 2 conservé |
| TC-FROT-007 | 1000 | 998 | Seuil absent, pas de régularisation automatique |
| TC-FROT-008 | 1000 | 998 | Litige bloquant, traitement manuel |
| TC-FROT-009 | 1000 | 998 | Rejeu du même règlement, aucune double écriture |
| TC-FROT-010 | 1000 | 998 | Devises différentes sans conversion validée, blocage |
| TC-FROT-011 | 980 | 980 | Avoir de 20 déjà comptabilisé sur facture initiale 1000, écart nul |
| TC-FROT-012 | 1000 | 998 | Annulation après imputation, restauration des soldes et traçabilité |

## Contrôles transverses
Vérifier écritures équilibrées, soldes, absence de double imputation, piste d'audit, disponibilité de financement selon contrat. Les attendus sont des hypothèses de recette génériques, pas des comportements attestés de CODIX IMX ou HPD.
