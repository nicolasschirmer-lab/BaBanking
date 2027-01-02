# PORT-BASE-001 — Baseline portefeuille isolée (décision PO)

1er janvier 2027 — décision [PORT-ANO-002](https://github.com/nicolasschirmer-lab/BaBanking/issues/33#issuecomment-8281343355) : nouvelle baseline distincte retenue. Prototype recette, sans fusion ni mise en production.

## Architecture
Base SQLite distincte, application_id ATBL et schéma baseline v1, workspace unique `portfolio-baseline-r58`. Le stockage historique v2 et sa continuité depuis 1 restent inchangés. La nouvelle base est créée en mode privé et refuse d'écraser tout fichier existant. Les 64 instantanés originaux (rev1–57, y compris les huit variantes 53 et les 29 refusés) sont archivés comme octets bruts au SHA Git ; aucun contenu invalide n'entre dans le flux valide. Le rapport d'audit est recalculé et comparé, tous les blobs sont vérifiés, l'ancre doit suivre exactement l'inventaire historique (58), aucune révision n'est renumérotée.
Le flux possède des métadonnées BASELINE_DISCONTINUOUS : ancre, commit et blob SHA, nombre d'archives, borne historique, préfixe 10, premier rejet 11, SHA-256 du rapport, référence de décision. Le contrôle profond reconstitue et réaudite les archives, vérifie les empreintes des révisions, leur continuité et la cohérence du journal. Les empreintes ne prouvent pas à elles seules la signature ou l'autorité d'un commit, ni la résistance à un administrateur SQLite.

## Exploitation en recette
Le CLI `portfolio_server.baseline` init exige le rapport exact, le manifeste de l'inventaire, la source validée, ses SHA, le workspace et la décision ainsi que `--accept-discontinuity`. `append` exige le prochain numéro exact, SHA Git, révision attendue, date non régressive. Rejeu exact sans mutation ; modification, saut, provenance divergente et empreinte incorrecte sont refusés/journalisés. `verify` réalise le contrôle profond. Aucun automatisme de collecte Git ni écriture réseau.
Le service loopback accepte les mêmes jetons techniques privés que l'API historique mais impose le workspace de la baseline. Les routes renvoient la métadonnée `baseline` ; les révisions antérieures à l'ancre ne sont pas exposées comme des révisions valides. Choisir explicitement `PORTFOLIO_BASELINE_ANCHOR=58` côté client. Les consommateurs historiques non opt-in refusent les réponses baseline. Aucun bearer dans le navigateur.
Le bundle Atlas garde les API métier 403 et la readiness 503 ; ce contrat ne remplace ni Citadel/BFF ni les autorisations utilisateur.

Exemples (chemins et secrets privés) :
```sh
python -m portfolio_server.baseline --db /chemin/prive/baseline.sqlite3 verify
python -m portfolio_server.baseline --db /chemin/prive/baseline.sqlite3 append --source-file /chemin/prive/reg-next.js --source-commit SHA40 --blob-sha SHA40 --expected-current 58
python -m portfolio_server.baseline --db /chemin/prive/baseline.sqlite3 serve --credentials /chemin/prive/credentials.json
```

## Preuves réelles
- Ancre 58 commit f96256a78c1d86a9b12bf4ab3c513f6196348a11, blob 530a5f7440f48911f1a1b2c6450a1791484681fe. Archive des 64 snapshots historiques exacts et rapport d'audit SHA-256 16a79600d70d19d88e9c7a9c9f3094c365b4a6c39d1f155d1a1ca527514babb7.
- Base privée distincte créée en recette, contrôle BASELINE_INTEGRITY_OK, 1 révision baseline et 64 archives ; 20 projets et 470 PBI. Aucune base historique modifiée.
- Trois clients techniques BA/Maestro/Atlas 200 + 304 sur le vrai serveur ; probe Atlas spécifique rev58 et provenance de discontinuité visibles ; mauvais jeton, ancre absente ou divergente refusés. Serveur local arrêté et jetons éphémères détruits.
- 61 tests Python (51 + 10 baseline), 25 tests Node ciblés BA, 42 tests Atlas et build Angular réussis. CLI de service réel testé.
- Adaptateur Atlas : [preuve](https://github.com/nicolasschirmer-lab/atlas/blob/f28b57259526ded18a14e137c2e4f7287fbb3cbc/docs/qualification/ATL-006.md).

Aucune qualification Sentinelle indépendante, aucun hébergement, fusion ou déploiement. La conservation intégrale de l'historique ne le transforme pas en historique validé ; le flux opérationnel commence explicitement à la révision 58.
