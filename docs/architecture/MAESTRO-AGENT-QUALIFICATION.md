# Qualification opérationnelle des agents — Sprint 1

Statut : NO-GO opérationnel tant que les preuves ci-dessous ne sont pas obtenues.

| Agent | Contrôle réel attendu |
|---|---|
| Architecte | Diagnostic puis correction sur branche isolée, diff et commit vérifiables |
| Éclaireur | Exécution indépendante des tests, rapport et verdict liés au commit corrigé |
| Sentinelle | Qualification indépendante, preuves de non-régression et décision GO/NO-GO |
| Maestro | Orchestration, corrélation des tentatives, reprise et journal durable |

## Conditions bloquantes
- Transport authentifié et autorisé, identité de chaque agent vérifiable.
- Preuve liée au client, projet, anomalie, version, opération et tentative.
- Aucun succès déduit d'un simple accusé de réception.
- Aucun rejeu automatique après résultat incertain.
- Aucun changement sur main, fusion ou publication.
- Les workflows GitHub de contrôle existants ne constituent pas des agents autonomes de correction. Leur déclenchement manuel exige leur présence sur la branche par défaut ; aucune modification de cette branche n'est autorisée dans ce sprint sans décision explicite.
- Qualification réelle sur environnement isolé, avec échec volontaire de recette, correction, nouvelle recette et décision indépendante.

## Preuves de clôture
Conserver les identifiants des exécutions, commits, rapports, décisions et anomalies résiduelles. Mettre à jour le backlog et le DCT. Un test simulé ne satisfait pas les critères opérationnels.
