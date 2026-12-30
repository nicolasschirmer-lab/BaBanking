# Affacturage — Lot 1
Statut : référentiel métier générique à valider selon contrat et réglementation applicable. Non intégré au moteur applicatif.

## AFF-001 — Cession
Acteurs : adhérent, débiteur, factor. Processus : réception, validation, contrôle doublon, enregistrement ou rejet motivé. Données : identifiants adhérent/débiteur, numéro facture, devise, montant, dates émission/échéance, contrat, avoirs.
- RG-AFF-001 : vérifier existence et validité du contrat et des parties.
- RG-AFF-002 : contrôler unicité selon clé contractuelle et gérer les rejets sans double comptabilisation.
- RG-AFF-003 : tracer chaque transition et motif.
- TC-AFF-001 : facture valide enregistrée une seule fois.
- TC-AFF-002 : rejeu identique sans double cession.
- TC-AFF-003 : contrat absent, rejet explicite.

## AFF-002 — Éligibilité
Processus : vérifier critères contractuels, litiges, échéance, limites, exclusions et devise. Distinguer cession, garantie et financement.
- RG-AFF-004 : appliquer critères versionnés du contrat ; ne pas supposer qu'une facture cédée est finançable.
- RG-AFF-005 : données obligatoires manquantes => décision indéterminée ou rejet motivé selon politique ; jamais acceptation implicite.
- RG-AFF-006 : conserver motifs et version des règles.
- TC-AFF-004 : facture éligible selon jeu contractuel.
- TC-AFF-005 : facture litigieuse exclue si contrat le prévoit.
- TC-AFF-006 : limite absente => pas de qualification automatique.

## AFF-003 — Financement
Exemple simplifié : assiette éligible 100000 EUR, quotité 90 %, plafond disponible 80000 EUR => financement brut maximal min(90000,80000)=80000 EUR avant autres retenues applicables. Ne pas déduire deux fois une réserve déjà intégrée dans la quotité. Distinguer encours, disponibilité, fonds de garantie, commissions et intérêts.
- RG-AFF-007 : calculer sur assiette éligible, limites et paramètres contractuels, avec arrondis définis.
- RG-AFF-008 : intégrer encours existants et retenues sans double déduction ; distinguer montant brut et net.
- RG-AFF-009 : empêcher financement négatif ou dépassement des limites applicables.
- TC-AFF-007 : exemple plafonné ci-dessus.
- TC-AFF-008 : disponibilité nulle => nouveau financement nul.
- TC-AFF-009 : quotité hors domaine autorisé => erreur explicite.

## Sources à vérifier avant qualification réglementaire
Code civil, articles 1321 et suivants (cession de créance) ; Code monétaire et financier, articles L313-23 et suivants lorsque le mécanisme Dailly est applicable ; contrat d'affacturage et procédures du factor. Aucun mécanisme juridique unique n'est présumé.

## Taxonomie
Domaine : affacturage. Fonctionnalités : cession, éligibilité, financement. Progiciels : CODIX IMX, HPD. Aucun comportement spécifique à ces progiciels n'est affirmé sans documentation.
