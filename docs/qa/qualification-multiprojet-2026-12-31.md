# Qualification multiprojet — 31 décembre 2026

Commit testé : `8d72b08663feb5157678e881d16ef7e5c871264c`.

- Non-régression : https://github.com/nicolasschirmer-lab/BaBanking/actions/runs/52896265534 — success.
- Playwright : https://github.com/nicolasschirmer-lab/BaBanking/actions/runs/52896265545 — success, étape npx playwright test réussie.
- TC-MP-002 : besoins et diagrammes isolés, persistance après rechargement, couverture Chromium desktop/tablette/mobile simulé. Résultat déduit du succès de la suite ; rapport individuel non inspecté.

GO technique sur le périmètre automatisé du commit testé. Recette Android Firefox réelle non réalisée ; déploiement et fusion non effectués.

Capitalisation : identifiants robustes, événement de changement de projet après création réussie, purge des états transitoires, contrôle du projet cible après import asynchrone. Appliquer ces contrôles aux futurs modules. ANO-MP-001 (Besoins) non reproduite avant correction ; défaut d'état transitoire graphique identifié par audit statique.
