# PORT-ANO-002 — Préflight de continuité historique

1er janvier 2027 — qualification de développement, non déployée.
Source : nicolasschirmer-lab/BaBanking, feature/portfolio-registry, commit 203390637c921c812bb7b616fe6928b59654e94d, fichier data/portfolio-registry.js. Inventaire de l'historique Git filtré par fichier au commit figé ; 64 versions récupérées. Vérification du SHA Git des octets de chaque blob. Cette comparaison ne vérifie ni signature ni provenance cryptographique des commits.

## Résultat observé

- 64 instantanés / 57 numéros ; aucune révision numérique manquante.
- 64/64 blobs conformes, 35/64 instantanés valides au schéma actuel, 29/64 refusés.
- Préfixe continu importable : 1–10 ; premier rejet : 11.
- Révision 53 : huit blobs différents, donc divergence de contenu. Aucune variante n'est choisie.
- Révision 57 valide mais hors du préfixe continu ; aucune approbation d'import direct.
- Inventaire détaillé : [rapport JSON](portfolio-history-audit-57.json).

## Recette
Base SQLite v2 **temporaire**, sans données d'exploitation :
1. Import batch des 10 premières révisions réelles : 10 insertions, intégrité OK.
2. Rejeu du même lot : UNCHANGED, 0 insertion.
3. Tentative d'import de la révision 11 : INVALID_SOURCE, journal BLOCKED, base inchangée à rev10 (10 révisions).
4. Probe Atlas sur le service Python réel : rev10, 13 projets, 144 PBI, sourceCommit 29941580bbe80de311d1db6b590b0337e39081c1 ; digest 009bbcc3034db38126c6556f3485b66912fe36c138aadf5b2cccd4c41cf72040 ; lecture 200 puis revalidation 304.
5. Serveur arrêté, jetons et base temporaire supprimés.

51 tests Python réussis (43 précédents + 8 tests préflight). L'audit ne modifie aucun fichier source, aucune base, et ne gagne aucune autorisation. Code retour 0 : prêt pour **revue** de synchronisation ; 2 : blocage historique ; 1 : manifeste/origine invalide.

## Reproduction du préflight
Préparer via un connecteur Git autorisé un manifeste JSON privé avec `schemaVersion:1`, `expectedLatestRevision`, et `entries` (revision, commit, blobSha, file). Lister tous les commits qui ont modifié le registre au commit cible et conserver les octets exacts sous noms locaux distincts. Aucune sélection automatique des variantes. Le résultat vérifie l'inventaire fourni, pas sa complétude indépendante.

```sh
python -m portfolio_server.audit_history --manifest /chemin/prive/history.json
```

## Décision de gouvernance à prendre
Deux options sûres, sans réécriture rétroactive :
- **Historique requalifié intégralement** : conserver les blobs d'origine, définir des corrections explicites, traiter les huit variantes 53 et faire approuver chaque résolution ; vérifier la chaîne d'intégrité et l'autorité des règles.
- **Nouvelle baseline opérationnelle distincte** : archiver les 64 originaux et leurs anomalies, créer un nouvel espace ou flux explicitement identifié comme démarrant à une révision source validée, conserver la discontinuité attestée, jamais présenter ce flux comme un historique continu 1–57. Nécessite choix explicite de gouvernance et conception/qualification dédiée.

Le préflight est en BLOCKED ; ne pas synchroniser la révision actuelle en enjambant les révisions invalides. Aucun provisionnement, fusion, déploiement ou visa Sentinelle.
