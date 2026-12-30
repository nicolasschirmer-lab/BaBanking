# QA-INFRA-001 — Playwright / Ubuntu

Preuve : https://github.com/nicolasschirmer-lab/BaBanking/actions/runs/52838805578

Cause observée : ubuntu-latest résout Ubuntu 26.04, non supporté par Playwright 1.58.2. Installation Chromium échouée ; aucun scénario navigateur exécuté.
Correction : épingler ubuntu-24.04 ; moderniser upload-artifact vers v5 pour traiter l'avertissement Node 20.
Statut : correction publiée, validation CI attendue.
Capitalisation : fixer les versions des environnements et outils de recette compatibles ; distinguer échec infrastructure et échec fonctionnel ; ne jamais qualifier une campagne non exécutée.
