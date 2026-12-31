# Qualification Angular — 31/12/2026

Commit 2ac5a78d7069512a4787ea7dd0070f2304cbad34, run 53008424594, job 164131885174. Étapes npm install, npm ci, npm test, build, installation Chromium, test:e2e et archivage réussies. Rapport 18348365267, build 18347711522. ANO-ANG-001: Ubuntu 26.04 incompatible avec Playwright 1.56.1; correction runner Ubuntu 24.04, contre-recette réussie. Clôture indépendante à effectuer.

Campagne précédente 53008237124: 39 tests unitaires réussis, zéro échec; bundle 126,51 kB, transfert estimé 37,01 kB, compilation 2,797 s. Recette limitée au shell non authentifié desktop et mobile émulé.

Lockfile: archive téléchargée, transfert du contenu vers GitHub non établi; conserver npm install puis npm ci jusqu'au commit du lockfile. Avertissement glob déprécié à analyser. Aucun merge, déploiement, ni synchronisation centrale.

## Convergence — contrôle CI du 31/12/2026

Commit qualifié par CI `0c6d88d44d89610b2c7a1aad0063c9437a328076`, run Angular `53049218269`, job `164267199259`. Installation de secours ignorée, `npm ci` réussi avec lockfile versionné ; 57 tests unitaires réussis, zéro échec ; build 126,96 kB (37,25 kB estimés), 2,804 s. Rapport Playwright extrait de l’artefact 18365200479 : 2/2 réussis (shell non authentifié desktop et mobile émulé), aucun échec, flaky ou skip. Build 18364433038 ; intégrité SHA-256 des deux ZIP et du lockfile vérifiée. Régressions BA push 53049218305 et PR 53049224110 réussies. Les avertissements glob@13.0.7, punycode, scripts npm et upload-artifact@v4 restent à analyser ; qualification authentifiée et indépendante non acquise.

Contre-recette suivante : messages explicites de connexion sur les trois modules et blocage de toutes les actions sans contexte ; résultats à constater sur le nouveau commit.
