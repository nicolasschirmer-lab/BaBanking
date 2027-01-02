# Candidat de convergence R87 — SEN-CTX

- Base immuable R86, BaBanking `363978447818c9db9a0075c29fefeb32458ba9b3`, PR #65. Les 21 projets / 706 éléments sont strictement conservés, aucune modification de statuts ni preuves existants. Ajout de 40 références SEN-CTX-001–040 dans le projet Sentinelle (100 → 140), total proposé 746 ; 36 P0, 4 P1.
- Source unique vérifiée par relecture au commit épinglé : https://github.com/nicolasschirmer-lab/sentinelle/blob/4babb8a20312394d3a642bc691b3bb9e12697500/backlog/contextual-qualification.json ; PR brouillon Sentinelle #28. Les critères, sprints et dépendances restent proposés à la revue. Les 40 PBI ne sont pas développés ni qualifiés. Les dépendances et rapprochements CAP/SNT/SH/KNW restent dans le backlog source, pas de doublon d'implémentation.
- Révision 87 proposée sur branche isolée ; aucune écriture dans la base privée, aucun append de révision en exploitation. Aucun changement de candidat R86 ni de sa qualification limitée. La PR #66 AUTH01 demeure indépendante.
- Le collecteur historique et le passage aux backlogs fédérés ne sont pas activés/modifiés ici. Pour la prochaine synchronisation, intégrer explicitement la source épinglée et préserver les 40 entrées ; ne jamais déduire une suppression ou une qualification par absence d'une source historique. Vérifier la révision centrale réellement disponible avant toute promotion pour éviter un doublon R87.
- Atlas #3, Maestro #1, BA #41 et Sentinelle #9–13 restent les points de pilotage existants. Aucune fusion, livraison, collecte de données réelles ou dépense. NO_GO implémentation et exploitation. 

## Vérifications locales sur fichiers matérialisés depuis le candidat R86
- 21/21 tests JS ciblés (19 catalogue existants + 2 SEN-CTX) ; 32/32 tests Python catalogue/SQLite/API loopback ; comparaison structurelle : 706 lignes préexistantes identiques. Aucun test applicatif contextuel ni campagne CI distante sollicités ; aucune qualification indépendante R87.
