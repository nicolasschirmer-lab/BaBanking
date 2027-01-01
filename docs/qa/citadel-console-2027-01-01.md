# CITADEL — Préqualification console (CIT-001)
Date : 2027-01-01. PR CITADEL #25, commit 008e7ca226aa7dc8828a8143ccf7f8a97082a503. Aucun merge.
- Lockfile Angular + compilation reproductible. Angular 21 : audit complet 19 modérées / 5 élevées ; correction non forcée insuffisante. ADR-003 : Angular 22.3.2, TS 6.0.3, Node 24.24.0 ; compilation 110,63 kB, npm audit complet/production exit 0 et aucune alerte signalée.
- 17/17 tests Node locaux, dont 3 tests de la sonde console. Pas de test navigateur local (binaire Chromium absent). La page n'expose que la vivacité, pas de données ou de session.
- CI build et audit bloquant ajoutés. Qualification indépendante et recette E2E restent en attente.
- Registre rev44 → rev45 : 18 projets / 421 éléments préservés, 48 PBI CITADEL + epic, 5 statuts actualisés et références immuables au candidat. Source réconciliée sans activation du mode fédéré.
- CI BA du précédent commit 1b47701dfacacced1441812e645c66394c84cfb9 : workflow de non-régression PR https://github.com/nicolasschirmer-lab/BaBanking/actions/runs/53072649370 et navigateur PR https://github.com/nicolasschirmer-lab/BaBanking/actions/runs/53072649378 réussis.
- Qualification candidate, aucune clôture de PBI, aucune approbation indépendante ou autorisation de production.
- CI CITADEL PR https://github.com/nicolasschirmer-lab/citadel/actions/runs/53073295536 : jobs test, console-build et console-audit terminés success ; npm ci, ng build et audits production/complet confirmés. CI PostgreSQL push https://github.com/nicolasschirmer-lab/citadel/actions/runs/53073290024 : success.
- Registre rev45 : 164/164 tests Node + 39/39 Python locaux ; validation Python du catalogue 18 projets et 421 éléments réussie. La CI du nouveau commit BA est à vérifier.
