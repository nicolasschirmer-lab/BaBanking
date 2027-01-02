# Candidat registre R91 — suivi de la recette SEN-CTX S0

Date : 2027-01-02. Base R90 : `515248b225632af61521725b150d38bbaf45255d`.

- 21 projets et 746 PBI inchangés en nombre. Seuls les 10 PBI S0 SEN-CTX-001/003/013/023/024/027/034/035/036/040 reçoivent le suivi de recette ; 736 autres lignes identiques. Les références sources restent immuables.
- Candidat Sentinelle exact : `ace4d18b46d4ab3b615bcf381353b6297ab937c9`. [PR 28](https://github.com/nicolasschirmer-lab/sentinelle/pull/28).
- [Rapport de recette immuable](https://github.com/nicolasschirmer-lab/sentinelle/blob/c9861a8fe2dc9d52cd203dc316744c084081762e/docs/qualification/SEN-CTX-S0-rec-verdict.md), [PR 30](https://github.com/nicolasschirmer-lab/sentinelle/pull/30).
- PASS_SYNTHETIC_S0_SCOPE : 60 blobs vérifiés, 20/20 scénarios séparés, 1093 assertions, 155/155 tests de régression et 10/10 portes négatives.
- NO_GO exploitation : revue humaine/organisationnelle indépendante non exécutée, intégration réelle non qualifiée. Harnais et données fictives séparés des tests de développement, mais même assistant. Anomalies P0 [#32 état](https://github.com/nicolasschirmer-lab/sentinelle/issues/32) et [#31 politique](https://github.com/nicolasschirmer-lab/sentinelle/issues/31) rattachées aux PBI existants, sans création de PBI portefeuille.
- Contrôles locaux registre R91 : 21 tests JavaScript et 32 tests Python réussis (53/53). Aucune fusion, aucun déploiement, aucune dépense, aucune synchronisation automatique ou écriture dans une base de production.

Le statut est borné au prototype synthétique. Il ne clôt pas le S0 ni ne vaut validation juridique ou autorisation d'exploitation.
