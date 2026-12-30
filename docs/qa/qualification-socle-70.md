# Qualification du socle 70 — 30 décembre 2026

Commit testé : 3a5b1ddefbec9d77e226a0a2650346ef015ff83f.
- Régression : https://github.com/nicolasschirmer-lab/BaBanking/actions/runs/52838975362 — succès, périmètre 55 tests.
- Navigateur : https://github.com/nicolasschirmer-lab/BaBanking/actions/runs/52838975778 — 15/15 réussis en 7,3 secondes.
- Rapport HTML : https://github.com/nicolasschirmer-lab/BaBanking/actions/runs/52838975778/artifacts/18277715871 — rétention 14 jours.

QA-INFRA-001 : correction Ubuntu 24.04 validée, clôture.
QA-DEBT-004 : premier socle navigateur validé, couverture à étendre.
QA-DEBT-002 : avertissements punycode et url.parse observés dans les actions ; upload-artifact v5 conserve un avertissement Node 20. Ne pas considérer cette dette comme résolue.

Périmètre : Chromium, trois viewports émulés, cinq scénarios chacun. Service workers désactivés ; pas de validation hors ligne, appareils physiques, autres navigateurs ni qualification bancaire réelle. Le moteur Frottement et le référentiel structuré restent à intégrer à l'interface active.

Prochain lot : raccordement du référentiel puis du simulateur, tests de non-régression et scénarios navigateur dédiés.
