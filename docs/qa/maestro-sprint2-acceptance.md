# Maestro — Sprint 2 : critères de recette

31 décembre 2026 — plan de recette, aucun résultat d'exécution revendiqué.

Le sprint 1 demeure ouvert pour qualification opérationnelle. Référentiel : registre central, révision 16, tickets #21 et #24.

| Cas | PBI | Scénario | Attendu |
|---|---|---|---|
| S2-01 | MAE-006 | Session expirée ou révoquée | Refus avant toute action, journal sans secret |
| S2-02 | MAE-013 | Utilisateur A tente de lire ou modifier une anomalie du client B | Refus sans divulgation de données |
| S2-03 | MAE-020 | Délégation limitée à un projet et une opération | Toute extension implicite est refusée |
| S2-04 | MAE-020 | Révocation pendant une collecte asynchrone | Résultat non divulgué, décision tracée |
| S2-05 | MAE-017 | Erreur contenant un jeton synthétique | Aucun jeton dans les logs, corrélation conservée |
| S2-06 | MAE-017 | Défaillance du collecteur de métriques | État indisponible explicite, aucun faux succès |
| S2-07 | AUD-MAESTRO-3 | Restauration sur copie isolée avec sauvegarde invalide | Refus, état initial préservé |
| S2-08 | MAE-013 | Parcours desktop, tablette, mobile avec deux clients | Isolation et parité des contrôles |

## Exécution
Comparer ces cas aux tests existants avant d'ajouter des tests. Exécuter la régression et la recette navigateur sur la branche. Éclaireur : rapport lié au SHA. Architecte : correction isolée. Sentinelle : verdict indépendant sur preuves. Les cas nécessitant un fournisseur réel restent bloqués tant que celui-ci n'est pas autorisé. Aucun secret, coût externe, merge ou publication autorisé. Ce document ne modifie pas les statuts du backlog.
