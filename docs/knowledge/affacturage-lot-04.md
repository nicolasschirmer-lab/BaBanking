# Affacturage — Lot 4
Statut : spécifications génériques non exécutées. Hypothèses contractuelles à valider. Pour e-invoicing/e-reporting, vérifier les textes et spécifications officielles en vigueur avant qualification réglementaire.

## AFF-013 — Recouvrement et relances
- RG-AFF-034 : Planifier selon échéance et politique.
- RG-AFF-035 : Suspendre selon litige ou accord autorisé.
- RG-AFF-036 : Tracer et éviter les doublons.
- TC-AFF-040 : Facture échue : relance selon calendrier.
- TC-AFF-041 : Facture non échue : pas de relance de retard.
- TC-AFF-042 : Litige bloquant : suspension.
- TC-AFF-043 : Rejeu : aucune relance en double.

## AFF-014 — Litiges et avoirs
- RG-AFF-037 : Contrôler référence et montant.
- RG-AFF-038 : Recalculer solde et éligibilité.
- RG-AFF-039 : Tracer résolution et annulation.
- TC-AFF-044 : Avoir 200 sur solde 1000 : solde 800.
- TC-AFF-045 : Référence absente : exception.
- TC-AFF-046 : Litige partiel : réévaluation contractuelle.
- TC-AFF-047 : Annulation avoir : restauration du solde.

## AFF-015 — Lettrage et rapprochement
- RG-AFF-040 : Contrôler référence, devise et unicité.
- RG-AFF-041 : Conserver les montants non affectés.
- RG-AFF-042 : Appliquer AFF-004 et tracer le délettrage.
- TC-AFF-048 : 1000 imputés sur 600 et 400 : résiduel nul.
- TC-AFF-049 : Référence incertaine : attente.
- TC-AFF-050 : Rejeu relevé : pas de doublon.
- TC-AFF-051 : Délettrage autorisé : soldes restaurés.

## AFF-016 — Impayés et rejets
- RG-AFF-043 : Identifier règlement initial et motif.
- RG-AFF-044 : Contrepasser selon schéma validé.
- RG-AFF-045 : Réévaluer financement et garantie.
- TC-AFF-052 : Rejet de 500 : restaurer créance de 500 si règlement initial intégralement annulé.
- TC-AFF-053 : Rejet sans règlement initial : exception.
- TC-AFF-054 : Rejeu rejet : pas de double écriture.
- TC-AFF-055 : Recalcul disponibilité après rejet.

## AFF-017 — Comptabilité et interfaces
- RG-AFF-046 : Contrôler équilibre par devise et schéma comptable.
- RG-AFF-047 : Garantir unicité des événements et rapprochement des totaux.
- RG-AFF-048 : Isoler les rejets et tracer les reprises.
- TC-AFF-056 : Écriture déséquilibrée : rejet.
- TC-AFF-057 : Lot rejoué : pas de doublon.
- TC-AFF-058 : Compte absent : exception.
- TC-AFF-059 : Écart de total interface : alerte.

## AFF-018 — E-invoicing et e-reporting
- RG-AFF-049 : Valider format et champs selon profil applicable.
- RG-AFF-050 : Distinguer statuts techniques et métier.
- RG-AFF-051 : Tracer identifiants, rejets et reprises.
- TC-AFF-060 : Facture conforme au profil : acceptation technique.
- TC-AFF-061 : Champ obligatoire absent : rejet motivé.
- TC-AFF-062 : Message dupliqué : traitement idempotent.
- TC-AFF-063 : Statut inconnu : exception sans transition implicite.

## AFF-019 — Affacturage revolving
- RG-AFF-052 : Recalculer capacité selon assiette et encours.
- RG-AFF-053 : Contrôler plafonds avant chaque tirage.
- RG-AFF-054 : Tracer remboursements, nouvelles cessions et dépassements.
- TC-AFF-064 : Capacité 80000, encours 60000 : disponible 20000.
- TC-AFF-065 : Remboursement 10000 à capacité constante : disponible 30000.
- TC-AFF-066 : Tirage supérieur à disponibilité : blocage hors dérogation.
- TC-AFF-067 : Baisse capacité sous encours : dépassement visible.

Contrôles transverses : intégrité référentielle, idempotence, audit, réévaluation de qualification. PNS en attente de définition confirmée. Aucun comportement spécifique IMX/HPD présumé.
