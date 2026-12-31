# Plan de recette indépendante Sentinelle — ANO-MAE-BLOCK-001
Référence : ticket #29. Plan préparé par Tech Lead, non exécuté par Sentinelle.
| Cas | Attendu | État |
|---|---|---|
| SNT-29-01 | Blocage Node/dépendances : bascule autorisée sans intervention PO | À exécuter en environnement réel |
| SNT-29-02 | GitHub inaccessible : journal et autre projet autorisé | À exécuter |
| SNT-29-03 | PBI alternative : réservation durable, exécution et preuve | Simulation CI disponible ; agent réel restant |
| SNT-29-04 | Aucun travail accessible : attente bornée sans faux succès | Simulation CI disponible |
| SNT-29-05 | Redémarrage : reprise sans double émission, identité réelle | Simulation CI disponible ; opérationnel restant |
| SNT-29-06 | Révocation et isolation tenant/projet | Simulation CI disponible ; identité réelle restante |
| SNT-29-07 | Registre BA : preuve et statut distincts, import opérationnel | CI 53033691917, import réel restant |
Preuves préexistantes : CI 53032424781 (615 tests dépôt), 53033691917 (163 Node + 38 Python). Ne pas les présenter comme campagne indépendante.
Clôture : exécuteur distinct, version exacte, environnement, résultats par cas, preuves, anomalies résiduelles et décision explicite. NO-GO clôture avant satisfaction. Aucun déploiement.
