# Sentinelle — incrément 03

Base : PR 8 non fusionnée, commit c4ffab7098d5971ca9703da30d28d2553552b3fe. Nouvelle PR empilée, pas de fusion automatique.

- SNT-01/03 : orchestrateur déterministe déclenché depuis l'onglet Sentinelle, campagne documentaire seule ou avec les 20 simulations Frottement. Chaque étape conserve sa preuve liée, sa révision et son résultat ; l'échec documentaire ne masque pas les tests de simulation. Une modification concurrente bloque le résultat combiné.
- SNT-03/05 : sélection contrôlée des cas Frottement, exécution ciblée réelle, rejet des périmètres vides/inconnus/doublons. Pas de GO complet après un rejeu partiel ; régression ciblée invalide une campagne complète précédente jusqu'à un nouveau rejeu complet.
- SNT-02/05/06 : journal dérivé des résultats historiques (régression, rejeu réussi) et vue dette technique des écarts de simulation avec identifiants de preuves. Écarts documentaires distingués de la dette technique. Pistes de correction déterministes basées sur familles de cas, non sur analyse automatique de code.
- SNT-04 : propositions d'investigation uniquement ; aucune écriture de code à partir de l'interface, aucune correction automatique, aucune fusion/déploiement.
- Dette d'architecture connue : convergence des modules historiques avec le stockage actif, mentionnée sans prétendre à un audit dynamique exhaustif.

Baseline 77/77 Node, branche 88/88 Node locaux ; 3 scénarios E2E supplémentaires × 3 tailles à qualifier dans CI. Les régressions techniques simulées des tests unitaires sont des fixtures, non des incidents réels. Persistance locale, pas de tâche de fond, aucune preuve métier indépendante, aucun accès aux systèmes clients.
