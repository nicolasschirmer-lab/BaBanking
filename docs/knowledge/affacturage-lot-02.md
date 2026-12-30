# Affacturage — Lot 2
Statut : hypothèses génériques de recette, non exécutées ; règles contractuelles à valider.

## AFF-005 — Fonds de garantie et fonds de réserve
Distinguer retenues contractuelles, réserves spécifiques et couverture du risque. Les appellations et mécanismes varient selon le factor.
- RG-AFF-010 : calculer chaque retenue sur son assiette contractuelle, avec taux, plafond, devise et arrondi versionnés.
- RG-AFF-011 : distinguer constitution, utilisation, restitution et solde ; tracer les mouvements.
- RG-AFF-012 : empêcher toute double déduction et toute restitution non autorisée.
- TC-AFF-010 : assiette 100000 EUR, retenue illustrative 10 % => 10000 EUR.
- TC-AFF-011 : restitution autorisée de 2000 EUR sur solde 10000 => 8000 EUR.
- TC-AFF-012 : restitution de 11000 sur solde 10000 => rejet selon politique sans découvert.
- TC-AFF-013 : retenue déjà intégrée dans la quotité => aucune seconde déduction.

## AFF-006 — Définancement
- RG-AFF-013 : réévaluer l'éligibilité après litige, échéance ou événement contractuel ; distinguer retrait d'éligibilité et écriture de régularisation.
- RG-AFF-014 : recalculer la disponibilité et identifier un éventuel dépassement, sans masquer le déficit.
- RG-AFF-015 : tracer cause, date, montant et annulation éventuelle ; assurer idempotence.
- TC-AFF-014 : créance de 10000 exclue, quotité 90 %, autres paramètres constants et plafond non contraignant => capacité brute réduite de 9000.
- TC-AFF-015 : rejeu du même événement => aucune double régularisation.
- TC-AFF-016 : levée du litige => réévaluation selon critères actuels, pas de refinancement implicite.

## AFF-007 — Encours et disponibilité
- RG-AFF-016 : distinguer capacité autorisée, encours utilisé, disponibilité signée et montant mobilisable.
- RG-AFF-017 : appliquer les plafonds et retenues contractuels sans double comptage.
- RG-AFF-018 : préserver la visibilité des dépassements et bloquer les nouveaux tirages non autorisés.
- TC-AFF-017 : capacité 80000, encours 60000 => disponibilité 20000.
- TC-AFF-018 : capacité 80000, encours 85000 => disponibilité signée -5000, nouveau tirage autorisé 0 en absence de dérogation.
- TC-AFF-019 : capacité égale à encours => disponibilité nulle.
- TC-AFF-020 : encours absent => calcul non qualifiable.

## PNS — À préciser
Acronyme et définition métier à confirmer auprès du référent avant création de règles ou de tests spécifiques. Ne pas présumer de son expansion ni du comportement IMX.

## Liens transverses
AFF-001 à AFF-004 : cession, éligibilité, financement et frottement. Recalculer les impacts après rapprochement ou annulation selon contrat. Vérifier intégrité référentielle, équilibre comptable, traçabilité et absence de qualification sans tests réussis.
