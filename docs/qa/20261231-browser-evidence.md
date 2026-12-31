# Qualification navigateur — 2026-12-31

Commit qualifié : bc1fbfebf2f81d0f5d31ff224a580d7b4cabbf46. PR #17, brouillon.

Source : https://github.com/nicolasschirmer-lab/BaBanking/actions/runs/52997259649 ; job 164094341932, journaux lus directement. Résultat 60 passed (26.3s), 20 par profil desktop/tablet/mobile, Chromium. Artefact 18343236542, rétention 14 jours, SHA256 95d661370f499998c149bbf74682e6a2185e9e61f9b2716917154849de260e1f (déclaré dans le journal, non recalculé).

TC-MP-002 isolation et persistance besoins/diagrammes : PASS trois profils. Création et persistance projet/besoins : PASS trois profils. Maestro Control Center (start/stop/refus), télémétrie mesurée, filtre anomalies et retour diagnostic, guidance anomalies historiques, sessions simulées isolées, rejet API malformée et intertenant : PASS trois profils.

QA-20261231-C/D : preuves favorables sur Control Center et télémétrie, clôture formelle à confirmer. A/B : correspondance exacte des anciens scénarios à vérifier avant clôture. Ne pas assimiler profil mobile Chromium à recette physique Android Firefox. Pas de validation production ni de correction logicielle dans ce commit documentaire. Prochaine étape : comparer anciens scénarios, actualiser registre central et qualifier persistance MAE-028. Aucun changement métier, fusion ou déploiement.
