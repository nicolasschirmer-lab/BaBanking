# Qualification technique — 30 décembre 2026

- Commit testé : 92a3aaf80f72bb24ed1395f6df9f59b2acc85ccc
- Exécution : https://github.com/nicolasschirmer-lab/BaBanking/actions/runs/52838187165
- Job : 163564752990
- Commande : npm test
- Résultat observé : 45 tests, 45 réussis, 0 échec, 0 ignoré, 0 annulé, 251.963194 ms.
- Campagne Frottement : assertion globale réussie (20 résultats attendus, 0 bloqué).
- ANO-FROT-001 : sélection temporelle validée dans le simulateur.
- ANO-FROT-002 : concurrence locale validée dans une instance JavaScript partagée.

## Dette et limites
- QA-DEBT-001 : avertissement de dépréciation Node 20 pour checkout@v4 et setup-node@v4 ; évaluer migration des actions et retester.
- QA-DEBT-002 : avertissement punycode pendant le nettoyage ; identifier la dépendance responsable avant correction.
- QA-DEBT-003 : vérifier inclusion des anciens tests core/render, non identifiés dans ce bilan de 45 tests.
- Pas de qualification bancaire réelle, de concurrence distribuée, ni de recette navigateur. Les assertions ne prouvent pas toutes les étapes des scénarios métier documentés.
- La campagne utilise des fixtures codées ; contrôler leur correspondance avec le référentiel JSON et les exigences approuvées.
