# Sentinelle — qualification navigateur Maestro
31 décembre 2026, 16:06 Europe/Paris. Référence immuable : e807d832b9a0d553c24e41d5a786a5f0fa1a7d1b, PR #17.

## Preuves CI
- Non-régression : succès, run 52985357536.
- Playwright : échec, run 52985357593, job 164054403785, étape 6. 45 réussis, 12 échoués (57 au total).
- Artefact : https://github.com/nicolasschirmer-lab/BaBanking/actions/runs/52985357593/artifacts/18336859679

## Anomalies à rapprocher du registre existant (identifiants provisoires)
| Référence | Symptôme | Périmètre |
|---|---|---|
| QA-20261231-A | Retour au diagnostic : bouton Recette — Éclaireur non atteint | desktop/tablet/mobile |
| QA-20261231-B | Historique d’exécution incomplet : bouton non atteint | desktop/tablet/mobile |
| QA-20261231-C | Titre Maestro Control Center absent | desktop/tablet/mobile |
| QA-20261231-D | Titre Supervision des agents absent | desktop/tablet/mobile |

Cause racine non établie : vérifier navigation, session, mocks API et erreurs JavaScript avant de modifier les assertions. Ne pas neutraliser les tests ni augmenter arbitrairement les délais.

## Requalification
Rejouer e2e/maestro.spec.js sur les trois profils, puis suite complète. Vérifier également création de deux projets, absence de fuite de besoins entre projets, rechargement et persistance, sans effacer les données utilisateur. La capture mobile Affacturage reste une preuve partielle. NO-GO production tant que les échecs ne sont pas expliqués et corrigés. Aucun test lancé par cette intervention : résultats CI consultés uniquement. Aucun changement métier, fusion ou déploiement. Branche isolée pour éviter les conflits avec la PR active.
