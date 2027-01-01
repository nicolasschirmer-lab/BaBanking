# ADR-004 — Garde-fous de l'autonomie déléguée

Architecture cible non implémentée. Rattachée à MAE-020, 022, 024, 025 et 016.

Risque 1 : lecture, diagnostics et tests non destructifs autonomes. Risque 2 : modifications réversibles avec précontrôles et sauvegarde selon impact. Risque 3 : code, migration, production : qualification indépendante et approbation habilitée, plan de restauration vérifié. Risque 4 : opérations irréversibles, socle partagé ou contournement de sécurité interdits en délégation ordinaire ; procédure centrale exceptionnelle seulement si autorisée, sans contournement des invariants de sécurité. Risque inconnu : refus par défaut. Classification côté serveur, non modifiable par le client pour abaisser le risque.

Contrôles obligatoires : isolation tenant, moindre privilège, plafonds de coûts, simulation avant action risquée, sauvegarde vérifiée, rollback si techniquement possible, journal d'audit, arrêt d'urgence et révocation, séparation auteur/qualificateur. Aucune modification directe du socle partagé par un client. Corrections client isolées et qualifiées. En cas de conflit, politique centrale minimale prioritaire. Tests négatifs obligatoires : élévation de privilèges, contournement de qualification, dépassement de budget, accès intertenant, risque inconnu, restauration indisponible. Pas de garantie de restauration des opérations irréversibles.
