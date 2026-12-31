# Sentinelle — incrément 02

Base : PR 6 non fusionnée, commit 24715889199e94b028209f6a9091318a103ed344. Branche et PR empilées : aucune fusion automatique.

- SNT-02/03 : anomalies isolées par projet et liées à une exigence ; déclaration manuelle ou création automatique sur échec/bloqué. La sévérité automatique P1 est une politique prudente proposée. Toute anomalie non clôturée bloque le GO documentaire.
- SNT-03/05 : transition ouverte → à rejouer avec correction → clôturée sous condition de résultat réussi déclaré après correction ; échec de rejeu ou régression rouvre l'anomalie. Révision locale monotone.
- SNT-03 : campagne documentaire déterministe, non vide, exécutant les contrôles d'intégrité, de périmètre, anomalies, statut et preuve déclarée par exigence ; journal du résultat attendu/obtenu, identifiant, date et révision. La campagne se périme après modification.
- SNT-03 : campagne de simulation Frottement existante (20 cas) réellement exécutée depuis Sentinelle, preuves conservées séparément. Elle ne modifie pas les résultats métier déclarés ni la qualification documentaire des projets.
- SNT-06 : registre, campagnes et détails de preuves accessibles dans l'onglet Sentinelle ; export JSON existant inclut les historiques.

Résultats locaux : 77/77 tests Node (11 nouveaux). Trois scénarios E2E ajoutés, trois tailles prévues ; exécution CI à vérifier sur la branche.
Limites : pas d'exécution arbitraire de tests externes ni d'agent autonome de correction, pas de preuve métier indépendante (rejeu déclaré), pas d'authentification ni d'audit infalsifiable, stockage local. Les campagnes sont déclenchées manuellement. Aucun changement de production. Les anomalies héritées d'avant l'incrément ne sont pas synthétisées rétroactivement ; les résultats KO existants bloquent déjà la qualification.
