# PORT-ANO-001 — Correctif du contrat de provenance Atlas/Nexus

1er janvier 2027 — branche feature/portfolio-registry, PR #20, non fusionnée.
Anomalie [#32](https://github.com/nicolasschirmer-lab/BaBanking/issues/32) détectée lors d'ATL-006.

## Diagnostic reproductible
Blob Git révision 56 fe0ec8606253e1cd176f4f868ea183a9a4a8bb4f vérifié : 20 projets et 468 PBI. Le validateur Python refuse « Élément de backlog invalide » ; Atlas/Nexus absents de l'allowlist, Nexus sans source projet et liens de branche non immuables.

## Correction
Allowlist étendue exclusivement aux deux dépôts vérifiés du même propriétaire (atlas, nexus), sources de commit SHA-40 et preuves Actions ; rejet maintenu des URL arbitraires, branches mutables et traversées. Alignement JS/Python. Nexus : source projet README et liens de branche remplacés par leurs équivalents au commit 67544f2182290fd8a6762cb219bae40c59700a91 ; chemins vérifiés dans l'arbre. Le lien du correctif historique Nexus est conservé au SHA exact. Révision 57 nouvelle, jamais de modification rétroactive des commits de registre. Anomalie inscrite au backlog.
ATL-006 : [preuve locale](https://github.com/nicolasschirmer-lab/atlas/blob/682800b52b53268fc1f2708b6074755528bd782e/docs/qualification/ATL-006.md), adaptateur API réel vérifié sur deux révisions historiques. L'interface reste non connectée.

## Vérification
- Validation du registre réel révision 57 par le validateur Python, catalogue JS testé.
- 22 tests Node ciblés registre/client, 43 tests Python stockage/API/synchronisation : tous réussis sur les fichiers matérialisés.
- Non-régression : refus de liens de branche, domaine/dépôt non prévu et preuves invalides.
- Aucune révision historique rejetée n'est modifiée ni contournée. Import du registre actuel dans la base opérationnelle non réalisé : la continuité d'import, la récupération des révisions historiques et leur éventuelle politique de correction restent à traiter. Aucun environnement permanent ni déploiement.
- Qualification indépendante Sentinelle en attente, anomalie maintenue ouverte.
